import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Image, RefreshControl, Animated,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { differenceInDays, parseISO, isToday, isTomorrow, format } from 'date-fns'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { getCitasPaciente } from '../../services/appointments.service'
import { getCalificacionByCita } from '../../services/reviews.service'
import { useAuth } from '../../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { getDateLocale } from '../../i18n'

const TABS = ['Próximas', 'Completadas', 'Canceladas']
const ESTADOS = {
  'Próximas': ['confirmada', 'reprogramada'],
  'Completadas': ['completada'],
  'Canceladas': ['cancelada'],
}

function cuentaRegresiva(fecha, horaInicio, t) {
  if (!fecha) return null
  const fechaDate = parseISO(fecha)
  const hora = horaInicio?.slice(0, 5) ?? ''
  if (isToday(fechaDate)) return t('hoy_a_las', { hora })
  if (isTomorrow(fechaDate)) return t('manana_a_las', { hora })
  const dias = differenceInDays(fechaDate, new Date())
  if (dias === 1) return t('en_un_dia')
  if (dias > 0) return t('en_dias', { dias })
  return null
}

function SkeletonCard() {
  const anim = React.useRef(new Animated.Value(0.4)).current
  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ])
    ).start()
  }, [])
  return (
    <Animated.View style={[styles.card, { opacity: anim }]}>
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: colors.borde }]} />
        <View style={{ flex: 1, gap: 8 }}>
          <View style={{ height: 14, backgroundColor: colors.borde, borderRadius: 6, width: '65%' }} />
          <View style={{ height: 12, backgroundColor: colors.borde, borderRadius: 6, width: '40%' }} />
        </View>
      </View>
    </Animated.View>
  )
}

function CitaCard({ cita, tabActiva, onPress, onCalificar, calificacion, t }) {
  const medico = cita.medicos
  const perfil = medico?.perfil
  const nombreMedico = `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`
  const horario = cita.horarios_disponibles
  const fecha = horario?.fecha ? format(parseISO(horario.fecha), "d 'de' MMMM yyyy", { locale: getDateLocale() }) : '—'
  const hora = horario?.hora_inicio?.slice(0, 5) ?? '—'
  const countdown = tabActiva === 'Próximas' ? cuentaRegresiva(horario?.fecha, horario?.hora_inicio, t) : null

  const badgeColor = {
    confirmada:  colors.exito,
    reprogramada: colors.advertencia,
    completada:  colors.textoClaro,
    cancelada:   colors.error,
  }[cita.estado] ?? colors.textoClaro

  const estadoLabel = {
    confirmada: t('estado_confirmada'),
    reprogramada: t('estado_reprogramada'),
    completada: t('estado_completada'),
    cancelada: t('estado_cancelada'),
  }[cita.estado] ?? cita.estado

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.cardTop}>
        {medico?.foto_url ? (
          <Image source={{ uri: medico.foto_url }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Text style={styles.avatarLetra}>{(perfil?.nombre ?? 'D')[0].toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardNombre} numberOfLines={1}>{nombreMedico}</Text>
          <Text style={styles.cardEsp}>{medico?.especialidades?.nombre}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: badgeColor + '20' }]}>
          <Text style={[styles.badgeTexto, { color: badgeColor }]}>{estadoLabel}</Text>
        </View>
      </View>

      <View style={styles.cardBottom}>
        <View style={styles.infoItem}>
          <Ionicons name="calendar-outline" size={14} color={colors.textoS} />
          <Text style={styles.cardFecha}>{fecha}</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="time-outline" size={14} color={colors.textoS} />
          <Text style={styles.cardHora}>{hora}</Text>
        </View>
      </View>

      {/* Cuenta regresiva */}
      {countdown && (
        <View style={styles.countdownWrap}>
          <Ionicons name="alarm-outline" size={13} color={colors.primario} />
          <Text style={styles.countdownTexto}>{countdown}</Text>
        </View>
      )}

      {/* Calificación / botón */}
      {tabActiva === 'Completadas' && (
        <View style={styles.calificacionRow}>
          {calificacion ? (
            <View style={styles.estrellasFila}>
              <Ionicons name="star" size={13} color={colors.advertencia} />
              <Text style={styles.estrellasTexto}>{calificacion.estrellas}/5 — {t('tu_resena')}</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.btnCalificar}
              onPress={e => { e.stopPropagation?.(); onCalificar() }}
              activeOpacity={0.85}
            >
              <Ionicons name="star-outline" size={14} color={colors.advertencia} />
              <Text style={styles.btnCalificarTexto}>{t('calificar_atencion')}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {cita.motivo ? (
        <View style={styles.motivoWrap}>
          <Ionicons name="document-text-outline" size={12} color={colors.textoClaro} />
          <Text style={styles.cardMotivo} numberOfLines={1}>{cita.motivo}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  )
}

export default function AppointmentsScreen({ navigation, route }) {
  const { session } = useAuth()
  const { t } = useTranslation()
  const [tabActiva, setTabActiva] = useState(route?.params?.tabInicial ?? 'Próximas')

  const TAB_LABELS = {
    'Próximas': t('proximas'),
    'Completadas': t('completadas'),
    'Canceladas': t('canceladas'),
  }
  const [todasCitas, setTodasCitas] = useState([])
  const [calificaciones, setCalificaciones] = useState({})
  const [cargando, setCargando] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const cargar = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setCargando(true)
    try {
      const data = await getCitasPaciente(session.user.id)
      setTodasCitas(data)

      // Check calificaciones for completadas
      const completadas = data.filter(c => c.estado === 'completada')
      const califs = {}
      await Promise.all(completadas.map(async c => {
        try {
          const cal = await getCalificacionByCita(c.id)
          if (cal) califs[c.id] = cal
        } catch {}
      }))
      setCalificaciones(califs)
    } catch {
      setTodasCitas([])
    } finally {
      setCargando(false)
      setRefreshing(false)
    }
  }, [session])

  useEffect(() => { cargar() }, [cargar])

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => cargar())
    return unsub
  }, [navigation, cargar])

  const citasFiltradas = todasCitas.filter(c => ESTADOS[tabActiva].includes(c.estado))

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.titulo}>{t('mis_citas')}</Text>
        <Text style={styles.subtitulo}>{citasFiltradas.length} {TAB_LABELS[tabActiva].toLowerCase()}</Text>
      </View>

      <View style={styles.tabs}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, tabActiva === tab && styles.tabActiva]}
            onPress={() => setTabActiva(tab)}
          >
            <Text style={[styles.tabTexto, tabActiva === tab && styles.tabTextoActivo]}>{TAB_LABELS[tab]}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {cargando ? (
        <FlatList
          data={[1, 2, 3]}
          keyExtractor={i => String(i)}
          contentContainerStyle={styles.lista}
          renderItem={() => <SkeletonCard />}
        />
      ) : (
        <FlatList
          data={citasFiltradas}
          keyExtractor={c => c.id}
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
              <Ionicons name="calendar-outline" size={48} color={colors.textoClaro} />
              <Text style={styles.vacioTitulo}>
                {{
                  'Próximas': t('sin_citas_proximas'),
                  'Completadas': t('sin_citas_completadas'),
                  'Canceladas': t('sin_citas_canceladas'),
                }[tabActiva]}
              </Text>
              {tabActiva === 'Próximas' && (
                <TouchableOpacity
                  style={styles.btnBuscar}
                  onPress={() => navigation.navigate('HomeTab', { screen: 'SearchDoctors' })}
                >
                  <Text style={styles.btnBuscarTexto}>{t('buscar_medico')}</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <CitaCard
              cita={item}
              tabActiva={tabActiva}
              t={t}
              calificacion={calificaciones[item.id]}
              onPress={() => navigation.navigate('AppointmentDetail', { cita: item })}
              onCalificar={() => navigation.navigate('Review', { cita: item })}
            />
          )}
        />
      )}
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
  vacioTitulo: { fontSize: 16, fontWeight: '600', color: colors.textoP, marginTop: 4 },
  btnBuscar: {
    marginTop: 8, paddingVertical: 10, paddingHorizontal: 24,
    backgroundColor: colors.primario, borderRadius: 10,
  },
  btnBuscarTexto: { color: colors.fondo, fontSize: 14, fontWeight: '600' },

  card: {
    backgroundColor: colors.fondo, borderRadius: 12,
    borderWidth: 1, borderColor: colors.borde, padding: 16, gap: 10,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 5, elevation: 2,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: colors.borde },
  avatarPlaceholder: {
    backgroundColor: colors.primarioClaro, justifyContent: 'center',
    alignItems: 'center', borderColor: colors.primarioClaro,
  },
  avatarLetra: { fontSize: 18, fontWeight: '700', color: colors.primario },
  cardInfo: { flex: 1 },
  cardNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  cardEsp: { fontSize: 13, color: colors.textoS, marginTop: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  badgeTexto: { fontSize: 11, fontWeight: '600' },
  cardBottom: { flexDirection: 'row', gap: 16 },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cardFecha: { fontSize: 13, color: colors.textoS },
  cardHora: { fontSize: 13, color: colors.textoS },
  countdownWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.primarioClaro, paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 8, alignSelf: 'flex-start',
  },
  countdownTexto: { fontSize: 12, color: colors.primario, fontWeight: '600' },
  calificacionRow: { marginTop: 2 },
  estrellasFila: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  estrellasTexto: { fontSize: 12, color: colors.textoS, fontWeight: '500' },
  btnCalificar: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 8, borderWidth: 1, borderColor: colors.advertencia,
    backgroundColor: colors.advertencia + '10',
  },
  btnCalificarTexto: { fontSize: 13, color: colors.advertencia, fontWeight: '600' },
  motivoWrap: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cardMotivo: { fontSize: 12, color: colors.textoClaro, fontStyle: 'italic', flex: 1 },
})
