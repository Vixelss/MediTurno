import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { format, parseISO, isToday } from 'date-fns'
import { es } from 'date-fns/locale'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { getCitasDoctor } from '../../services/doctor.service'

function saludoHora() {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

function CitaHoyCard({ cita, onPress }) {
  const paciente = cita.perfiles
  const horario = cita.horarios_disponibles
  const hora = horario?.hora_inicio?.slice(0, 5) ?? '—'
  const horaFin = horario?.hora_fin?.slice(0, 5) ?? '—'
  const nombreP = paciente ? `${paciente.nombre} ${paciente.apellido}` : 'Paciente'

  return (
    <TouchableOpacity style={styles.citaCard} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.citaHora}>
        <Text style={styles.citaHoraTexto}>{hora}</Text>
        <Text style={styles.citaHoraFin}>{horaFin}</Text>
      </View>
      <View style={styles.citaLinea} />
      <View style={{ flex: 1 }}>
        <Text style={styles.citaPaciente}>{nombreP}</Text>
        {cita.motivo ? (
          <Text style={styles.citaMotivo} numberOfLines={1}>{cita.motivo}</Text>
        ) : null}
        {cita.para_otra_persona && cita.nombre_paciente_real ? (
          <Text style={styles.citaPara}>Para: {cita.nombre_paciente_real}</Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textoClaro} />
    </TouchableOpacity>
  )
}

export default function DoctorHomeScreen({ navigation }) {
  const { perfil, session } = useAuth()
  const [citasHoy, setCitasHoy] = useState([])
  const [refreshing, setRefreshing] = useState(false)

  const cargar = useCallback(async (isRefresh = false) => {
    if (!session?.user?.id) return
    if (isRefresh) setRefreshing(true)
    try {
      const todas = await getCitasDoctor(session.user.id)
      const hoyFecha = format(new Date(), 'yyyy-MM-dd')
      const filtradas = todas
        .filter(c => c.estado === 'confirmada' && c.horarios_disponibles?.fecha === hoyFecha)
        .sort((a, b) => (a.horarios_disponibles?.hora_inicio ?? '').localeCompare(b.horarios_disponibles?.hora_inicio ?? ''))
      setCitasHoy(filtradas)
    } catch {} finally {
      setRefreshing(false)
    }
  }, [session])

  useEffect(() => { cargar() }, [cargar])

  const fechaHoy = format(new Date(), "EEEE d 'de' MMMM", { locale: es })

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => cargar(true)} tintColor={colors.primario} colors={[colors.primario]} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.saludo}>{saludoHora()},</Text>
            <Text style={styles.nombre} numberOfLines={1}>
              {perfil?.nombre ?? 'Doctor'} {perfil?.apellido ?? ''}
            </Text>
          </View>
          <View style={styles.avatarWrap}>
            {perfil?.foto_url ? (
              <Image source={{ uri: perfil.foto_url }} style={styles.avatar} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarLetra}>{(perfil?.nombre ?? 'D')[0].toUpperCase()}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Fecha y stats */}
        <View style={styles.seccion}>
          <View style={styles.statsCard}>
            <View style={styles.statItem}>
              <Text style={styles.statValor}>{citasHoy.length}</Text>
              <Text style={styles.statLabel}>Citas hoy</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={{ flex: 1 }}>
              <View style={styles.fechaFila}>
                <Ionicons name="calendar" size={14} color={colors.primario} />
                <Text style={styles.fechaHoyTexto}>{fechaHoy}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Citas del día */}
        <View style={styles.seccion}>
          <View style={styles.seccionHeader}>
            <Text style={styles.seccionTitulo}>Agenda de hoy</Text>
            <TouchableOpacity onPress={() => navigation.navigate('DoctorAppointments')}>
              <Text style={styles.verTodo}>Ver todo</Text>
            </TouchableOpacity>
          </View>
          {citasHoy.length === 0 ? (
            <View style={styles.vacio}>
              <Ionicons name="calendar-outline" size={40} color={colors.textoClaro} />
              <Text style={styles.vacioTexto}>Sin citas programadas para hoy</Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {citasHoy.map(c => (
                <CitaHoyCard
                  key={c.id}
                  cita={c}
                  onPress={() => navigation.navigate('DoctorCitaDetail', { cita: c, modo: 'detalle' })}
                />
              ))}
            </View>
          )}
        </View>

        {/* Accesos rápidos */}
        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Accesos rápidos</Text>
          <View style={styles.accesosFila}>
            <TouchableOpacity
              style={styles.accesoCard}
              onPress={() => navigation.navigate('QRScanner')}
              activeOpacity={0.8}
            >
              <View style={[styles.accesoIcono, { backgroundColor: colors.exito + '18' }]}>
                <Ionicons name="qr-code-outline" size={22} color={colors.exito} />
              </View>
              <Text style={styles.accesoTexto}>Escanear QR</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.accesoCard}
              onPress={() => navigation.navigate('DoctorAvailability')}
              activeOpacity={0.8}
            >
              <View style={[styles.accesoIcono, { backgroundColor: colors.advertencia + '18' }]}>
                <Ionicons name="calendar-outline" size={22} color={colors.advertencia} />
              </View>
              <Text style={styles.accesoTexto}>Disponibilidad</Text>
            </TouchableOpacity>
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
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16,
    backgroundColor: colors.fondo, borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  saludo: { fontSize: 13, color: colors.textoS, fontWeight: '500' },
  nombre: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginTop: 1 },
  avatarWrap: {},
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.primarioClaro, borderWidth: 2, borderColor: colors.primario + '30',
    justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
  },
  avatarLetra: { fontSize: 18, fontWeight: '700', color: colors.primario },

  seccion: { paddingHorizontal: 16, paddingTop: 20 },
  seccionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP },
  verTodo: { fontSize: 13, color: colors.primario, fontWeight: '600' },

  statsCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: colors.fondo, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.borde,
    shadowColor: '#1E293B', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  statItem: { alignItems: 'center', gap: 2 },
  statValor: { fontSize: 28, fontWeight: '700', color: colors.primario },
  statLabel: { fontSize: 11, color: colors.textoClaro },
  statDivider: { width: 1, height: 36, backgroundColor: colors.borde },
  fechaFila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fechaHoyTexto: { fontSize: 13, color: colors.textoS, fontWeight: '500', flex: 1 },

  citaCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.fondo, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: colors.borde,
    shadowColor: '#1E293B', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  citaHora: { alignItems: 'center', minWidth: 40 },
  citaHoraTexto: { fontSize: 13, fontWeight: '700', color: colors.primario },
  citaHoraFin: { fontSize: 10, color: colors.textoClaro },
  citaLinea: { width: 2, height: 36, backgroundColor: colors.primario + '40', borderRadius: 1 },
  citaPaciente: { fontSize: 14, fontWeight: '700', color: colors.textoP },
  citaMotivo: { fontSize: 12, color: colors.textoS, marginTop: 2 },
  citaPara: { fontSize: 11, color: colors.textoClaro, marginTop: 2 },

  vacio: { alignItems: 'center', paddingVertical: 28, gap: 8 },
  vacioTexto: { fontSize: 14, color: colors.textoClaro },

  accesosFila: { flexDirection: 'row', gap: 12 },
  accesoCard: {
    flex: 1, backgroundColor: colors.fondo, borderRadius: 14, padding: 16,
    alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.borde,
    shadowColor: '#1E293B', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  accesoIcono: {
    width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center',
  },
  accesoTexto: { fontSize: 13, fontWeight: '600', color: colors.textoP },
})
