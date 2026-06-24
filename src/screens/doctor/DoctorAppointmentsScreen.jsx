import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Alert, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { getCitasDoctor, cancelarCitaPorMedico } from '../../services/doctor.service'
import { useDialog } from '../../context/DialogContext'

const TABS = ['Próximas', 'Completadas', 'Canceladas']
const ESTADOS = {
  'Próximas':    ['confirmada'],
  'Completadas': ['completada'],
  'Canceladas':  ['cancelada'],
}

function CitaCard({ cita, tabActiva, onCancelar, onEscanear, onPress }) {
  const paciente = cita.perfiles
  const horario = cita.horarios_disponibles
  const nombreP = paciente ? `${paciente.nombre} ${paciente.apellido}` : '—'
  const fecha = horario?.fecha ? format(parseISO(horario.fecha), "d 'de' MMMM yyyy", { locale: es }) : '—'
  const hora = horario?.hora_inicio?.slice(0, 5) ?? '—'

  const badgeColor = {
    confirmada:  colors.exito,
    completada:  colors.textoClaro,
    cancelada:   colors.error,
  }[cita.estado] ?? colors.textoClaro

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardHeader}>
        <View style={styles.cardAvatar}>
          <Text style={styles.cardAvatarLetra}>{nombreP[0]?.toUpperCase()}</Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardNombre}>{nombreP}</Text>
          {cita.motivo ? <Text style={styles.cardMotivo} numberOfLines={1}>{cita.motivo}</Text> : null}
          {cita.para_otra_persona && cita.nombre_paciente_real
            ? <Text style={styles.cardPara}>Para: {cita.nombre_paciente_real}</Text>
            : null}
        </View>
        <View style={[styles.badge, { backgroundColor: badgeColor + '20' }]}>
          <Text style={[styles.badgeTexto, { color: badgeColor }]}>
            {cita.estado.charAt(0).toUpperCase() + cita.estado.slice(1)}
          </Text>
        </View>
      </View>

      <View style={styles.cardBottom}>
        <View style={styles.infoItem}>
          <Ionicons name="calendar-outline" size={13} color={colors.textoS} />
          <Text style={styles.infoTexto}>{fecha}</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="time-outline" size={13} color={colors.textoS} />
          <Text style={styles.infoTexto}>{hora}</Text>
        </View>
      </View>

      {tabActiva === 'Próximas' && (
        <View style={styles.acciones}>
          <TouchableOpacity style={styles.btnEscanear} onPress={onEscanear} activeOpacity={0.85}>
            <Ionicons name="qr-code-outline" size={16} color={colors.fondo} />
            <Text style={styles.btnEscanearTexto}>Escanear QR</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnCancelar} onPress={onCancelar} activeOpacity={0.85}>
            <Ionicons name="close-outline" size={16} color={colors.error} />
            <Text style={styles.btnCancelarTexto}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  )
}

export default function DoctorAppointmentsScreen({ navigation }) {
  const { session } = useAuth()
  const dialog = useDialog()
  const [tab, setTab] = useState('Próximas')
  const [citas, setCitas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const cargar = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setCargando(true)
    try {
      const data = await getCitasDoctor(session.user.id)
      setCitas(data)
    } catch {
      setCitas([])
    } finally {
      setCargando(false)
      setRefreshing(false)
    }
  }, [session])

  useEffect(() => { cargar() }, [cargar])

  function handleCancelar(cita) {
    dialog.confirm({
      titulo: 'Cancelar cita',
      mensaje: `¿Cancelar la cita de ${cita.perfiles?.nombre ?? 'este paciente'}?`,
      tipo: 'pregunta',
      destructivo: true,
      textoConfirmar: 'Sí, cancelar',
      textoCancelar: 'No',
      onConfirm: async () => {
        try {
          await cancelarCitaPorMedico(cita.id, session.user.id)
          setCitas(prev => prev.map(c => c.id === cita.id ? { ...c, estado: 'cancelada' } : c))
        } catch (e) {
          dialog.alert('Error', e.message, 'error')
        }
      },
    })
  }

  const citasFiltradas = citas.filter(c => ESTADOS[tab].includes(c.estado))

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Mis citas</Text>
        <Text style={styles.subtitulo}>{citasFiltradas.length} {tab.toLowerCase()}</Text>
      </View>

      <View style={styles.tabs}>
        {TABS.map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActiva]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabTexto, tab === t && styles.tabTextoActivo]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={citasFiltradas}
        keyExtractor={c => c.id}
        contentContainerStyle={styles.lista}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => cargar(true)} tintColor={colors.primario} colors={[colors.primario]} />}
        ListEmptyComponent={
          !cargando ? (
            <View style={styles.vacio}>
              <Ionicons name="calendar-outline" size={48} color={colors.textoClaro} />
              <Text style={styles.vacioTexto}>Sin citas {tab.toLowerCase()}</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <CitaCard
            cita={item}
            tabActiva={tab}
            onCancelar={() => handleCancelar(item)}
            onEscanear={() => navigation.navigate('QRScanner')}
            onPress={() => navigation.navigate('DoctorCitaDetail', { cita: item, modo: 'detalle' })}
          />
        )}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },
  header: {
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14,
    backgroundColor: colors.fondo, borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 13, color: colors.textoS, marginTop: 2 },

  tabs: {
    flexDirection: 'row', backgroundColor: colors.fondo,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  tab: { flex: 1, paddingVertical: 13, alignItems: 'center' },
  tabActiva: { borderBottomWidth: 2, borderBottomColor: colors.primario },
  tabTexto: { fontSize: 14, color: colors.textoS, fontWeight: '500' },
  tabTextoActivo: { color: colors.primario, fontWeight: '700' },

  lista: { padding: 16, gap: 12 },
  vacio: { alignItems: 'center', paddingTop: 60, gap: 10 },
  vacioTexto: { fontSize: 16, fontWeight: '600', color: colors.textoP },

  card: {
    backgroundColor: colors.fondo, borderRadius: 12, padding: 16, gap: 12,
    borderWidth: 1, borderColor: colors.borde,
    shadowColor: '#1E293B', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 5, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center',
  },
  cardAvatarLetra: { fontSize: 18, fontWeight: '700', color: colors.primario },
  cardInfo: { flex: 1 },
  cardNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  cardMotivo: { fontSize: 12, color: colors.textoS, marginTop: 1 },
  cardPara: { fontSize: 11, color: colors.textoClaro },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  badgeTexto: { fontSize: 11, fontWeight: '600' },
  cardBottom: { flexDirection: 'row', gap: 16 },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  infoTexto: { fontSize: 13, color: colors.textoS },

  acciones: { flexDirection: 'row', gap: 10 },
  btnEscanear: {
    flex: 1, height: 42, borderRadius: 10, backgroundColor: colors.primario,
    justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6,
  },
  btnEscanearTexto: { color: colors.fondo, fontSize: 13, fontWeight: '600' },
  btnCancelar: {
    flex: 1, height: 42, borderRadius: 10,
    borderWidth: 1.5, borderColor: colors.error,
    justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6,
    backgroundColor: colors.error + '08',
  },
  btnCancelarTexto: { color: colors.error, fontSize: 13, fontWeight: '600' },
})
