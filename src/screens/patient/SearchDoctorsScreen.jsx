import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  StyleSheet, ScrollView, Image, Modal, Switch,
  Animated, RefreshControl,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { getMedicos, getEspecialidades } from '../../services/doctors.service'
import { useTranslation } from 'react-i18next'

const PRECIO_RANGOS = [
  { valor: 'todos',  clave: 'precio_todos' },
  { valor: 'bajo',   clave: 'precio_bajo' },
  { valor: 'medio',  clave: 'precio_medio' },
  { valor: 'alto',   clave: 'precio_alto' },
]

function Estrellas({ valor, size = 12 }) {
  const llenas = Math.round(valor)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <Ionicons
          key={i}
          name={i <= llenas ? 'star' : 'star-outline'}
          size={size}
          color={i <= llenas ? colors.advertencia : colors.borde}
        />
      ))}
      <Text style={{ color: colors.textoS, fontSize: 11, marginLeft: 3, fontWeight: '600' }}>
        {Number(valor).toFixed(1)}
      </Text>
    </View>
  )
}

function SkeletonCard() {
  const anim = useRef(new Animated.Value(0.4)).current
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ])
    ).start()
  }, [])
  return (
    <Animated.View style={[styles.card, { opacity: anim }]}>
      <View style={styles.cardTopFila}>
        <View style={[styles.cardAvatar, { backgroundColor: colors.borde }]} />
        <View style={{ flex: 1, gap: 8 }}>
          <View style={{ height: 14, backgroundColor: colors.borde, borderRadius: 6, width: '70%' }} />
          <View style={{ height: 12, backgroundColor: colors.borde, borderRadius: 6, width: '50%' }} />
          <View style={{ height: 10, backgroundColor: colors.borde, borderRadius: 6, width: '40%' }} />
        </View>
      </View>
      <View style={{ height: 44, backgroundColor: colors.borde, borderRadius: 10 }} />
    </Animated.View>
  )
}

function DoctorCard({ medico, onVerPerfil, disponibleLabel, sinCitasLabel, t }) {
  const nombre = `Dr${medico.genero === 'femenino' ? 'a' : ''}. ${medico.perfil?.nombre ?? ''} ${medico.perfil?.apellido ?? ''}`
  const precio = medico.consultorio?.precio_consulta

  return (
    <View style={styles.card}>
      <View style={styles.cardTopFila}>
        <View style={styles.avatarWrap}>
          {medico.foto_url ? (
            <Image source={{ uri: medico.foto_url }} style={styles.cardAvatar} />
          ) : (
            <View style={[styles.cardAvatar, styles.cardAvatarPlaceholder]}>
              <Text style={styles.avatarLetra}>
                {(medico.perfil?.nombre ?? 'D')[0].toUpperCase()}
              </Text>
            </View>
          )}
          {medico.verificado && (
            <View style={styles.verificadoBadge}>
              <Ionicons name="checkmark-circle" size={14} color={colors.primario} />
            </View>
          )}
          <View style={[
            styles.dispBadge,
            { backgroundColor: medico.disponibleEstaSemana ? colors.exito + '18' : colors.error + '18' },
          ]}>
            <View style={[
              styles.dispDot,
              { backgroundColor: medico.disponibleEstaSemana ? colors.exito : colors.error },
            ]} />
            <Text style={[
              styles.dispTexto,
              { color: medico.disponibleEstaSemana ? colors.exito : colors.error },
            ]}>
              {medico.disponibleEstaSemana ? disponibleLabel : sinCitasLabel}
            </Text>
          </View>
        </View>

        <View style={styles.cardInfo}>
          <Text style={styles.cardNombre} numberOfLines={1}>{nombre}</Text>
          <Text style={styles.cardEsp}>{medico.especialidades?.nombre}</Text>
          <Estrellas valor={medico.calificacion_promedio ?? 0} />
          <View style={styles.expFila}>
            <Ionicons name="time-outline" size={12} color={colors.textoClaro} />
            <Text style={styles.cardExp}>{medico.anios_experiencia} {t('anios_exp')}</Text>
            {precio != null && (
              <>
                <View style={styles.sepPunto} />
                <Ionicons name="cash-outline" size={12} color={colors.textoClaro} />
                <Text style={styles.cardExp}>${precio}</Text>
              </>
            )}
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.btnVerPerfil} onPress={() => onVerPerfil(medico)} activeOpacity={0.85}>
        <Ionicons name="person-outline" size={15} color={colors.primario} />
        <Text style={styles.btnVerPerfilTexto}>{t('ver_perfil')}</Text>
      </TouchableOpacity>
    </View>
  )
}

export default function SearchDoctorsScreen({ navigation }) {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const [medicos, setMedicos] = useState([])
  const [especialidades, setEspecialidades] = useState([])
  const [cargando, setCargando] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [espSeleccionada, setEspSeleccionada] = useState(null)
  const [generoSel, setGeneroSel] = useState(null)
  const [precioRango, setPrecioRango] = useState('todos')
  const [soloVerificados, setSoloVerificados] = useState(false)
  const [modalFiltros, setModalFiltros] = useState(false)
  const [modalEspecialidad, setModalEspecialidad] = useState(false)

  const espNombre = espSeleccionada
    ? (especialidades.find(e => e.id === espSeleccionada)?.nombre ?? t('todas'))
    : t('todas')

  const filtrosActivos = [
    espSeleccionada !== null,
    generoSel !== null,
    precioRango !== 'todos',
    soloVerificados,
  ].filter(Boolean).length

  useEffect(() => {
    getEspecialidades().then(setEspecialidades).catch(() => {})
  }, [])

  const cargar = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setCargando(true)
    try {
      const data = await getMedicos({
        especialidad_id: espSeleccionada,
        genero: generoSel,
        nombre: busqueda.trim() || undefined,
        soloVerificados,
        precioRango,
      })
      setMedicos(data)
    } catch {
      setMedicos([])
    } finally {
      setCargando(false)
      setRefreshing(false)
    }
  }, [espSeleccionada, generoSel, busqueda, soloVerificados, precioRango])

  useEffect(() => { cargar() }, [cargar])

  function limpiar() {
    setBusqueda('')
    setEspSeleccionada(null)
    setGeneroSel(null)
    setPrecioRango('todos')
    setSoloVerificados(false)
  }

  function aplicarFiltros() {
    setModalFiltros(false)
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.titulo}>{t('doctores')}</Text>
          <Text style={styles.subtitulo}>{t('encuentra_especialista')}</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={colors.textoClaro} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('buscar_nombre')}
            placeholderTextColor={colors.textoClaro}
            value={busqueda}
            onChangeText={setBusqueda}
            returnKeyType="search"
          />
          {busqueda.length > 0 && (
            <TouchableOpacity onPress={() => setBusqueda('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={18} color={colors.textoClaro} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filtros button */}
        <TouchableOpacity
          style={[styles.filtrosBtn, filtrosActivos > 0 && styles.filtrosBtnActivo]}
          onPress={() => setModalFiltros(true)}
          activeOpacity={0.8}
        >
          <Ionicons
            name="options-outline"
            size={16}
            color={filtrosActivos > 0 ? colors.fondo : colors.textoS}
          />
          {filtrosActivos > 0 && (
            <Text style={styles.filtrosBadge}>{filtrosActivos}</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Results info */}
      {!cargando && (
        <View style={styles.resultadosBar}>
          <Text style={styles.resultadosTexto}>
            {medicos.length} {medicos.length !== 1 ? t('medico_plural') : t('medico_singular')}
          </Text>
          {(filtrosActivos > 0 || espSeleccionada || busqueda) && (
            <TouchableOpacity onPress={limpiar}>
              <Text style={styles.limpiarLink}>{t('limpiar_todo')}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* List */}
      {cargando ? (
        <ScrollView contentContainerStyle={styles.lista}>
          {[1, 2, 3].map(i => <SkeletonCard key={i} />)}
        </ScrollView>
      ) : (
        <FlatList
          data={medicos}
          keyExtractor={m => m.id}
          contentContainerStyle={styles.lista}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => cargar(true)}
              tintColor={colors.primario}
              colors={[colors.primario]}
            />
          }
          ListEmptyComponent={
            <View style={styles.vacio}>
              <Ionicons name="search-outline" size={48} color={colors.textoClaro} />
              <Text style={styles.vacioTitulo}>{t('sin_resultados')}</Text>
              <Text style={styles.vacioSub}>{t('prueba_otros_filtros')}</Text>
              <TouchableOpacity onPress={limpiar} style={styles.limpiarBtn}>
                <Text style={styles.limpiarBtnTexto}>{t('limpiar_filtros')}</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <DoctorCard
              medico={item}
              t={t}
              onVerPerfil={m => navigation.navigate('DoctorProfile', { medicoId: m.id })}
              disponibleLabel={t('disponible')}
              sinCitasLabel={t('sin_citas')}
            />
          )}
        />
      )}

      {/* Modal de filtros */}
      <Modal
        visible={modalFiltros}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setModalFiltros(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} onPress={() => setModalFiltros(false)} />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>{t('filtros')}</Text>
              <TouchableOpacity onPress={limpiar}>
                <Text style={styles.resetTexto}>{t('restablecer')}</Text>
              </TouchableOpacity>
            </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>

            {/* Especialidad — abre submenú */}
            <Text style={styles.filtroLabel}>{t('especialidad')}</Text>
            <TouchableOpacity
              style={styles.espSelector}
              onPress={() => setModalEspecialidad(true)}
              activeOpacity={0.8}
            >
              <View style={styles.espSelectorIzq}>
                <View style={styles.espSelectorIcon}>
                  <Ionicons name="medkit-outline" size={16} color={colors.primario} />
                </View>
                <Text style={[styles.espSelectorTexto, espSeleccionada && styles.espSelectorTextoActivo]}>
                  {espNombre}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textoClaro} />
            </TouchableOpacity>

            {/* Género */}
            <Text style={styles.filtroLabel}>{t('genero_medico')}</Text>
            <View style={styles.generoFila}>
              {[
                { valor: null,        clave: 'todos',  icono: 'people-outline' },
                { valor: 'masculino', clave: 'hombre', icono: 'man-outline' },
                { valor: 'femenino',  clave: 'mujer',  icono: 'woman-outline' },
              ].map(({ valor, clave, icono }) => (
                <TouchableOpacity
                  key={String(valor)}
                  style={[styles.generoBtn, generoSel === valor && styles.generoBtnActivo]}
                  onPress={() => setGeneroSel(valor)}
                >
                  <Ionicons
                    name={icono}
                    size={15}
                    color={generoSel === valor ? colors.primario : colors.textoS}
                  />
                  <Text style={[styles.generoBtnTexto, generoSel === valor && styles.generoBtnActivo2]}>
                    {t(clave)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Precio */}
            <Text style={styles.filtroLabel}>{t('rango_precio')}</Text>
            <View style={styles.precioFila}>
              {PRECIO_RANGOS.map(r => (
                <TouchableOpacity
                  key={r.valor}
                  style={[styles.precioBtn, precioRango === r.valor && styles.precioBtnActivo]}
                  onPress={() => setPrecioRango(r.valor)}
                >
                  <Text style={[styles.precioBtnTexto, precioRango === r.valor && styles.precioBtnTextoActivo]}>
                    {t(r.clave)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Verificados */}
            <View style={styles.verificadoFila}>
              <View style={styles.verificadoIzq}>
                <View style={styles.verificadoIconWrap}>
                  <Ionicons name="shield-checkmark-outline" size={16} color={colors.primario} />
                </View>
                <View>
                  <Text style={styles.verificadoTexto}>{t('solo_verificados')}</Text>
                  <Text style={styles.verificadoSub}>{t('solo_verificados_sub')}</Text>
                </View>
              </View>
              <Switch
                value={soloVerificados}
                onValueChange={setSoloVerificados}
                trackColor={{ false: colors.borde, true: colors.primario + '60' }}
                thumbColor={soloVerificados ? colors.primario : colors.textoClaro}
              />
            </View>

          </ScrollView>
            <TouchableOpacity style={[styles.aplicarBtn, { marginTop: 12 }]} onPress={aplicarFiltros}>
              <Text style={styles.aplicarBtnTexto}>{t('aplicar_filtros')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Submenú de especialidad */}
      <Modal
        visible={modalEspecialidad}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setModalEspecialidad(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} onPress={() => setModalEspecialidad(false)} />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setModalEspecialidad(false)} style={styles.espBackBtn}>
                <Ionicons name="arrow-back" size={20} color={colors.primario} />
              </TouchableOpacity>
              <Text style={styles.modalTitulo}>{t('seleccionar_especialidad')}</Text>
              <View style={{ width: 32 }} />
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
              <TouchableOpacity
                style={[styles.espOpcion, !espSeleccionada && styles.espOpcionActiva]}
                onPress={() => { setEspSeleccionada(null); setModalEspecialidad(false) }}
              >
                <Text style={[styles.espOpcionTexto, !espSeleccionada && styles.espOpcionTextoActivo]}>
                  {t('todas')}
                </Text>
                {!espSeleccionada && <Ionicons name="checkmark-circle" size={20} color={colors.primario} />}
              </TouchableOpacity>
              {especialidades.map(e => {
                const activa = espSeleccionada === e.id
                return (
                  <TouchableOpacity
                    key={e.id}
                    style={[styles.espOpcion, activa && styles.espOpcionActiva]}
                    onPress={() => { setEspSeleccionada(e.id); setModalEspecialidad(false) }}
                  >
                    <Text style={[styles.espOpcionTexto, activa && styles.espOpcionTextoActivo]}>
                      {e.nombre}
                    </Text>
                    {activa && <Ionicons name="checkmark-circle" size={20} color={colors.primario} />}
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },

  header: {
    paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14,
    backgroundColor: colors.fondo,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 13, color: colors.textoS, marginTop: 1 },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: colors.fondo,
  },
  searchRow: {
    flex: 1, flexDirection: 'row', alignItems: 'center', height: 44,
    borderWidth: 1, borderColor: colors.borde, borderRadius: 10,
    backgroundColor: colors.fondoGris, paddingHorizontal: 12, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.textoP },

  filtrosBtn: {
    width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.borde,
    backgroundColor: colors.fondoGris, justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 4,
  },
  filtrosBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  filtrosBadge: {
    fontSize: 12, fontWeight: '700', color: colors.fondo,
  },

  resultadosBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 8,
  },
  resultadosTexto: { fontSize: 12, color: colors.textoClaro, fontWeight: '500' },
  limpiarLink: { fontSize: 12, color: colors.primario, fontWeight: '600' },

  lista: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 12 },

  card: {
    backgroundColor: colors.fondo, borderRadius: 12,
    borderWidth: 1, borderColor: colors.borde, padding: 16, gap: 14,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  cardTopFila: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  avatarWrap: { alignItems: 'center', gap: 6 },
  cardAvatar: {
    width: 64, height: 64, borderRadius: 32,
    borderWidth: 2, borderColor: colors.borde,
  },
  cardAvatarPlaceholder: {
    backgroundColor: colors.primarioClaro, justifyContent: 'center',
    alignItems: 'center', borderColor: colors.primarioClaro,
  },
  avatarLetra: { fontSize: 24, fontWeight: '700', color: colors.primario },
  verificadoBadge: {
    position: 'absolute', bottom: 26, right: -3,
    backgroundColor: colors.fondo, borderRadius: 8, padding: 1,
  },
  dispBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: 12,
  },
  dispDot: { width: 6, height: 6, borderRadius: 3 },
  dispTexto: { fontSize: 10, fontWeight: '600' },

  cardInfo: { flex: 1, gap: 4 },
  cardNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  cardEsp: { fontSize: 13, color: colors.textoS },
  expFila: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  cardExp: { fontSize: 12, color: colors.textoClaro },
  sepPunto: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.textoClaro },

  btnVerPerfil: {
    height: 42, borderRadius: 10, borderWidth: 1.5, borderColor: colors.primario,
    alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 6,
    backgroundColor: colors.primarioClaro,
  },
  btnVerPerfilTexto: { color: colors.primario, fontSize: 14, fontWeight: '600' },

  vacio: { alignItems: 'center', paddingTop: 60, gap: 8 },
  vacioTitulo: { fontSize: 16, fontWeight: '600', color: colors.textoP, marginTop: 4 },
  vacioSub: { fontSize: 14, color: colors.textoS },
  limpiarBtn: {
    marginTop: 8, paddingVertical: 10, paddingHorizontal: 24,
    backgroundColor: colors.primario, borderRadius: 10,
  },
  limpiarBtnTexto: { color: colors.fondo, fontSize: 14, fontWeight: '600' },

  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: {
    backgroundColor: colors.fondo, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 20, paddingBottom: 36, paddingTop: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.12, shadowRadius: 10, elevation: 10,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borde,
    alignSelf: 'center', marginBottom: 16,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20,
  },
  modalTitulo: { fontSize: 18, fontWeight: '700', color: colors.textoP },
  resetTexto: { fontSize: 14, color: colors.primario, fontWeight: '600' },

  filtroLabel: { fontSize: 13, fontWeight: '600', color: colors.textoS, marginBottom: 10, marginTop: 4 },

  // Selector de especialidad (fila que abre el submenú)
  espSelector: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 13, marginBottom: 20,
    borderWidth: 1, borderColor: colors.borde, borderRadius: 12,
    backgroundColor: colors.fondoGris,
  },
  espSelectorIzq: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  espSelectorIcon: {
    width: 32, height: 32, borderRadius: 8, backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  espSelectorTexto: { fontSize: 14, color: colors.textoS, fontWeight: '500' },
  espSelectorTextoActivo: { color: colors.primario, fontWeight: '700' },

  // Submenú de especialidad
  espBackBtn: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  espOpcion: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 15, borderRadius: 12,
    borderWidth: 1, borderColor: colors.borde, backgroundColor: colors.fondoGris,
    marginBottom: 10,
  },
  espOpcionActiva: { borderColor: colors.primario, backgroundColor: colors.primarioClaro },
  espOpcionTexto: { fontSize: 15, color: colors.textoP, fontWeight: '500' },
  espOpcionTextoActivo: { color: colors.primario, fontWeight: '700' },

  generoFila: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  generoBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.borde,
    backgroundColor: colors.fondoGris,
  },
  generoBtnActivo: { backgroundColor: colors.primarioClaro, borderColor: colors.primario },
  generoBtnTexto: { fontSize: 13, color: colors.textoS, fontWeight: '500' },
  generoBtnActivo2: { color: colors.primario, fontWeight: '600' },

  precioFila: { flexDirection: 'row', gap: 8, marginBottom: 20, flexWrap: 'wrap' },
  precioBtn: {
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20,
    borderWidth: 1, borderColor: colors.borde, backgroundColor: colors.fondoGris,
  },
  precioBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  precioBtnTexto: { fontSize: 13, color: colors.textoS, fontWeight: '500' },
  precioBtnTextoActivo: { color: colors.fondo, fontWeight: '600' },

  verificadoFila: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.borde, marginBottom: 20,
  },
  verificadoIzq: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  verificadoIconWrap: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  verificadoTexto: { fontSize: 14, fontWeight: '600', color: colors.textoP },
  verificadoSub: { fontSize: 12, color: colors.textoS, marginTop: 1 },

  aplicarBtn: {
    height: 50, backgroundColor: colors.primario, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  aplicarBtnTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
