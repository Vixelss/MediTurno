import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Image, FlatList, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { format, parseISO, startOfWeek, addDays, isSameDay } from 'date-fns'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { getCitasPaciente } from '../../services/appointments.service'
import { getMedicosRecientes } from '../../services/doctors.service'
import { getUnreadCount } from '../../services/notifications.service'
import { useTranslation } from 'react-i18next'
import { getDateLocale } from '../../i18n'

function saludoHora(t) {
  const h = new Date().getHours()
  if (h < 12) return t('saludo_dias')
  if (h < 19) return t('saludo_tardes')
  return t('saludo_noches')
}

function generarSemana() {
  const hoy = new Date()
  const inicio = startOfWeek(hoy, { weekStartsOn: 1 })
  return Array.from({ length: 7 }, (_, i) => addDays(inicio, i))
}

const DIAS_CORTO = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

function CalendarioSemanal({ citas, diaSeleccionado, onSelectDia }) {
  const semana = generarSemana()
  const hoy = new Date()

  const citasPorFecha = {}
  for (const c of citas) {
    const fecha = c.horarios_disponibles?.fecha
    if (fecha) {
      if (!citasPorFecha[fecha]) citasPorFecha[fecha] = []
      citasPorFecha[fecha].push(c)
    }
  }

  return (
    <View style={calStyles.wrap}>
      {semana.map((dia, i) => {
        const isoFecha = format(dia, 'yyyy-MM-dd')
        const estesDia = isSameDay(dia, diaSeleccionado)
        const esHoy = isSameDay(dia, hoy)
        const tieneCita = !!citasPorFecha[isoFecha]?.length

        return (
          <TouchableOpacity
            key={i}
            style={[
              calStyles.diaBtn,
              estesDia && calStyles.diaBtnActivo,
              esHoy && !estesDia && calStyles.diaBtnHoy,
            ]}
            onPress={() => onSelectDia(dia)}
            activeOpacity={0.75}
          >
            <Text style={[calStyles.diaNom, estesDia && calStyles.diaTextoActivo]}>{DIAS_CORTO[i]}</Text>
            <Text style={[calStyles.diaNum, estesDia && calStyles.diaTextoActivo]}>
              {format(dia, 'd')}
            </Text>
            {tieneCita && (
              <View style={[calStyles.punto, estesDia && calStyles.puntoActivo]} />
            )}
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

const calStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 4, paddingVertical: 8,
  },
  diaBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, gap: 4,
  },
  diaBtnActivo: { backgroundColor: colors.primario },
  diaBtnHoy: { backgroundColor: colors.primarioClaro },
  diaNom: { fontSize: 11, color: colors.textoS, fontWeight: '500' },
  diaNum: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  diaTextoActivo: { color: colors.fondo },
  punto: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primario },
  puntoActivo: { backgroundColor: colors.fondo },
})

function CitaDia({ cita, onPress }) {
  if (!cita) return null
  const medico = cita.medicos
  const perfil = medico?.perfil
  const nombre = `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`
  const hora = cita.horarios_disponibles?.hora_inicio?.slice(0, 5) ?? '—'

  return (
    <TouchableOpacity style={styles.citaDiaCard} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.citaDiaIcono}>
        <Ionicons name="calendar" size={18} color={colors.primario} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.citaDiaNombre} numberOfLines={1}>{nombre}</Text>
        <Text style={styles.citaDiaEsp}>{medico?.especialidades?.nombre}</Text>
      </View>
      <View style={styles.citaDiaHoraWrap}>
        <Ionicons name="time-outline" size={12} color={colors.textoS} />
        <Text style={styles.citaDiaHora}>{hora}</Text>
      </View>
    </TouchableOpacity>
  )
}

function MedicoRecienteCard({ medico, onPress }) {
  const nombre = `Dr${medico.genero === 'femenino' ? 'a' : ''}. ${medico.perfil?.nombre ?? ''} ${medico.perfil?.apellido?.charAt(0) ?? ''}.`
  return (
    <TouchableOpacity style={styles.medicoCard} onPress={onPress} activeOpacity={0.8}>
      {medico.foto_url ? (
        <Image source={{ uri: medico.foto_url }} style={styles.medicoAvatar} />
      ) : (
        <View style={[styles.medicoAvatar, styles.medicoAvatarPH]}>
          <Text style={styles.medicoAvatarLetra}>{(medico.perfil?.nombre ?? 'D')[0].toUpperCase()}</Text>
        </View>
      )}
      {medico.verificado && (
        <View style={styles.medicoVerif}>
          <Ionicons name="checkmark-circle" size={12} color={colors.primario} />
        </View>
      )}
      <Text style={styles.medicoNombre} numberOfLines={2}>{nombre}</Text>
      <Text style={styles.medicoEsp} numberOfLines={1}>{medico.especialidades?.nombre}</Text>
    </TouchableOpacity>
  )
}

export default function HomeScreen({ navigation }) {
  const { perfil, session } = useAuth()
  const { t } = useTranslation()
  const [citas, setCitas] = useState([])
  const [medicosRecientes, setMedicosRecientes] = useState([])
  const [badgeCount, setBadgeCount] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [diaSeleccionado, setDiaSeleccionado] = useState(new Date())

  const cargar = useCallback(async (isRefresh = false) => {
    if (!session?.user?.id) return
    if (isRefresh) setRefreshing(true)
    else setCargando(true)
    try {
      const [citasData, medRecData, count] = await Promise.all([
        getCitasPaciente(session.user.id),
        getMedicosRecientes(session.user.id),
        getUnreadCount(session.user.id),
      ])
      const confirmadas = citasData.filter(c => c.estado === 'confirmada')
      setCitas(confirmadas)
      setMedicosRecientes(medRecData)
      setBadgeCount(count)
    } catch {
      // pass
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

  const diaIso = format(diaSeleccionado, 'yyyy-MM-dd')
  const citaDelDia = citas.find(c => c.horarios_disponibles?.fecha === diaIso)

  const inicial = (perfil?.nombre ?? 'U')[0].toUpperCase()

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => cargar(true)}
            tintColor={colors.primario}
            colors={[colors.primario]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.saludo}>{saludoHora(t)},</Text>
            <Text style={styles.nombre} numberOfLines={1}>
              {perfil?.nombre ?? 'Usuario'} {perfil?.apellido ?? ''}
            </Text>
          </View>
          <View style={styles.headerAcciones}>
            <TouchableOpacity
              style={styles.notifBtn}
              onPress={() => navigation.navigate('NotificationsTab')}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="notifications-outline" size={22} color={colors.textoP} />
              {badgeCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeTexto}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('ProfileTab')}
              activeOpacity={0.75}
            >
              {perfil?.foto_url ? (
                <Image source={{ uri: perfil.foto_url }} style={styles.avatarHeader} />
              ) : (
                <View style={styles.avatarHeader}>
                  <Text style={styles.avatarHeaderLetra}>{inicial}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Calendario semanal */}
        <View style={styles.seccion}>
          <View style={styles.seccionHeader}>
            <Text style={styles.seccionTitulo}>{t('esta_semana')}</Text>
            <TouchableOpacity onPress={() => navigation.navigate('AppointmentsTab')}>
              <Text style={styles.verTodo}>{t('citas')}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.calendarioCard}>
            <CalendarioSemanal
              citas={citas}
              diaSeleccionado={diaSeleccionado}
              onSelectDia={setDiaSeleccionado}
            />
            {citaDelDia ? (
              <CitaDia
                cita={citaDelDia}
                onPress={() => navigation.navigate('AppointmentsTab', {
                  screen: 'AppointmentDetail',
                  params: { cita: citaDelDia },
                })}
              />
            ) : (
              <View style={styles.sinCitaDia}>
                <Text style={styles.sinCitaDiaTexto}>
                  {t('sin_citas_dia', { fecha: format(diaSeleccionado, "d 'de' MMM", { locale: getDateLocale() }) })}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Accesos rápidos */}
        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>{t('accesos_rapidos')}</Text>
          <View style={styles.accesosFila}>
            <TouchableOpacity
              style={styles.accesoCard}
              onPress={() => navigation.navigate('SearchDoctors')}
              activeOpacity={0.8}
            >
              <View style={[styles.accesoIcono, { backgroundColor: colors.primario + '15' }]}>
                <Ionicons name="search" size={22} color={colors.primario} />
              </View>
              <Text style={styles.accesoTexto}>{t('buscar_medico')}</Text>
              <Text style={styles.accesoSub}>{t('encuentra_especialista')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.accesoCard}
              onPress={() => navigation.navigate('AppointmentsTab')}
              activeOpacity={0.8}
            >
              <View style={[styles.accesoIcono, { backgroundColor: colors.exito + '15' }]}>
                <Ionicons name="calendar" size={22} color={colors.exito} />
              </View>
              <Text style={styles.accesoTexto}>{t('mis_citas')}</Text>
              <Text style={styles.accesoSub}>
                {citas.length} {citas.length !== 1 ? t('proximas_min_pl') : t('proximas_min')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Médicos recientes */}
        {medicosRecientes.length > 0 && (
          <View style={styles.seccion}>
            <View style={styles.seccionHeader}>
              <Text style={styles.seccionTitulo}>{t('medicos_recientes')}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.medicosRow}
            >
              {medicosRecientes.map(m => (
                <MedicoRecienteCard
                  key={m.id}
                  medico={m}
                  onPress={() => navigation.navigate('DoctorProfile', { medicoId: m.id })}
                />
              ))}
              <TouchableOpacity
                style={styles.verMasCard}
                onPress={() => navigation.navigate('SearchDoctors')}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-forward" size={22} color={colors.primario} />
                <Text style={styles.verMasTexto}>{t('ver_mas')}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}

        {/* Tip de salud */}
        <View style={styles.seccion}>
          <View style={styles.tipCard}>
            <Ionicons name="heart" size={20} color={colors.primario} />
            <View style={{ flex: 1 }}>
              <Text style={styles.tipTitulo}>{t('tip_salud_titulo')}</Text>
              <Text style={styles.tipTexto}>{t('tip_salud_texto')}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },
  scroll: { paddingBottom: 24 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16,
    backgroundColor: colors.fondo,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  saludo: { fontSize: 13, color: colors.textoS, fontWeight: '500' },
  nombre: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginTop: 1 },
  headerAcciones: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  notifBtn: { position: 'relative' },
  badge: {
    position: 'absolute', top: -4, right: -4,
    backgroundColor: colors.error, borderRadius: 8,
    minWidth: 16, height: 16, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 3, borderWidth: 1.5, borderColor: colors.fondo,
  },
  badgeTexto: { color: colors.fondo, fontSize: 11, fontWeight: '700' },
  avatarHeader: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: colors.primarioClaro,
    borderWidth: 2, borderColor: colors.primario + '30',
    justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden',
  },
  avatarHeaderLetra: { fontSize: 16, fontWeight: '700', color: colors.primario },

  seccion: { paddingHorizontal: 16, paddingTop: 20 },
  seccionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP },
  verTodo: { fontSize: 13, color: colors.primario, fontWeight: '600' },

  calendarioCard: {
    backgroundColor: colors.fondo, borderRadius: 14,
    borderWidth: 1, borderColor: colors.borde, padding: 12,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  citaDiaCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginTop: 8, padding: 12, borderRadius: 10,
    backgroundColor: colors.primarioClaro,
    borderWidth: 1, borderColor: colors.primario + '30',
  },
  citaDiaIcono: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: colors.primario + '15',
    justifyContent: 'center', alignItems: 'center',
  },
  citaDiaNombre: { fontSize: 14, fontWeight: '600', color: colors.textoP },
  citaDiaEsp: { fontSize: 12, color: colors.textoS, marginTop: 1 },
  citaDiaHoraWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: colors.fondo, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  citaDiaHora: { fontSize: 12, fontWeight: '600', color: colors.textoP },
  sinCitaDia: {
    marginTop: 8, paddingVertical: 12, alignItems: 'center',
    borderRadius: 10, backgroundColor: colors.fondoGris,
  },
  sinCitaDiaTexto: { fontSize: 13, color: colors.textoClaro },

  accesosFila: { flexDirection: 'row', gap: 12 },
  accesoCard: {
    flex: 1, backgroundColor: colors.fondo, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.borde, gap: 8,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  accesoIcono: {
    width: 44, height: 44, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  accesoTexto: { fontSize: 14, fontWeight: '700', color: colors.textoP },
  accesoSub: { fontSize: 12, color: colors.textoS },

  medicosRow: { paddingRight: 4, gap: 12 },
  medicoCard: {
    width: 110, backgroundColor: colors.fondo, borderRadius: 14, padding: 12,
    alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.borde,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  medicoAvatar: {
    width: 54, height: 54, borderRadius: 27,
    borderWidth: 2, borderColor: colors.borde,
  },
  medicoAvatarPH: {
    backgroundColor: colors.primarioClaro, justifyContent: 'center',
    alignItems: 'center', borderColor: colors.primarioClaro,
  },
  medicoAvatarLetra: { fontSize: 20, fontWeight: '700', color: colors.primario },
  medicoVerif: {
    position: 'absolute', top: 10, right: 8,
    backgroundColor: colors.fondo, borderRadius: 7, padding: 1,
  },
  medicoNombre: { fontSize: 12, fontWeight: '600', color: colors.textoP, textAlign: 'center', lineHeight: 16 },
  medicoEsp: { fontSize: 11, color: colors.textoS, textAlign: 'center' },
  verMasCard: {
    width: 90, backgroundColor: colors.primarioClaro, borderRadius: 14, padding: 12,
    alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1, borderColor: colors.primario + '30',
  },
  verMasTexto: { fontSize: 12, color: colors.primario, fontWeight: '600' },

  tipCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: colors.fondo, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.borde,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  tipTitulo: { fontSize: 13, fontWeight: '700', color: colors.textoP, marginBottom: 3 },
  tipTexto: { fontSize: 12, color: colors.textoS, lineHeight: 18 },
})
