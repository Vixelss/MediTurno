import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { colors } from '../../constants/colors'
import { getCitasPaciente } from '../../services/appointments.service'
import { useAuth } from '../../context/AuthContext'

const TABS = ['Próximas', 'Completadas', 'Canceladas']
const ESTADOS = { 'Próximas': ['confirmada'], 'Completadas': ['completada'], 'Canceladas': ['cancelada'] }

function CitaCard({ cita, onPress }) {
  const medico = cita.medicos
  const perfil = medico?.perfil
  const nombreMedico = `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`
  const horario = cita.horarios_disponibles
  const fecha = horario?.fecha ? format(parseISO(horario.fecha), "d 'de' MMMM yyyy", { locale: es }) : '—'
  const hora = horario?.hora_inicio?.slice(0, 5) ?? '—'

  const badgeColor = {
    confirmada: colors.exito,
    reprogramada: colors.advertencia,
    completada: colors.textoClaro,
    cancelada: colors.error,
  }[cita.estado] ?? colors.textoClaro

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
          <Text style={styles.cardNombre}>{nombreMedico}</Text>
          <Text style={styles.cardEsp}>{medico?.especialidades?.nombre}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: badgeColor + '20' }]}>
          <Text style={[styles.badgeTexto, { color: badgeColor }]}>
            {cita.estado.charAt(0).toUpperCase() + cita.estado.slice(1)}
          </Text>
        </View>
      </View>
      <View style={styles.cardBottom}>
        <Text style={styles.cardFecha}>📅 {fecha}</Text>
        <Text style={styles.cardHora}>🕐 {hora}</Text>
      </View>
      {cita.motivo ? <Text style={styles.cardMotivo} numberOfLines={1}>Motivo: {cita.motivo}</Text> : null}
    </TouchableOpacity>
  )
}

export default function AppointmentsScreen({ navigation, route }) {
  const { session } = useAuth()
  const [tabActiva, setTabActiva] = useState(route?.params?.tabInicial ?? 'Próximas')
  const [todasCitas, setTodasCitas] = useState([])
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const data = await getCitasPaciente(session.user.id)
      setTodasCitas(data)
    } catch {
      setTodasCitas([])
    } finally {
      setCargando(false)
    }
  }, [session])

  useEffect(() => { cargar() }, [cargar])

  // Refrescar al volver a esta pantalla
  useEffect(() => {
    const unsub = navigation.addListener('focus', cargar)
    return unsub
  }, [navigation, cargar])

  const citasFiltradas = todasCitas.filter(c => ESTADOS[tabActiva].includes(c.estado))

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Mis citas</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, tabActiva === tab && styles.tabActiva]}
            onPress={() => setTabActiva(tab)}
          >
            <Text style={[styles.tabTexto, tabActiva === tab && styles.tabTextoActivo]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {cargando ? (
        <ActivityIndicator style={{ flex: 1 }} color={colors.primario} size="large" />
      ) : (
        <FlatList
          data={citasFiltradas}
          keyExtractor={c => c.id}
          contentContainerStyle={styles.lista}
          ListEmptyComponent={
            <View style={styles.vacio}>
              <Text style={styles.vacioTexto}>No tienes citas {tabActiva.toLowerCase()}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <CitaCard
              cita={item}
              onPress={() => navigation.navigate('AppointmentDetail', { cita: item })}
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
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12,
    backgroundColor: colors.fondo, borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP },

  tabs: { flexDirection: 'row', backgroundColor: colors.fondo, borderBottomWidth: 1, borderBottomColor: colors.borde },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActiva: { borderBottomWidth: 2, borderBottomColor: colors.primario },
  tabTexto: { fontSize: 14, color: colors.textoS, fontWeight: '500' },
  tabTextoActivo: { color: colors.primario, fontWeight: '700' },

  lista: { padding: 16, gap: 12 },
  vacio: { alignItems: 'center', paddingTop: 60 },
  vacioTexto: { fontSize: 15, color: colors.textoS },

  card: {
    backgroundColor: colors.fondo, borderRadius: 8,
    borderWidth: 1, borderColor: colors.borde, padding: 14, gap: 10,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  avatarPlaceholder: { backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center' },
  avatarLetra: { fontSize: 18, fontWeight: '700', color: colors.primario },
  cardInfo: { flex: 1 },
  cardNombre: { fontSize: 14, fontWeight: '700', color: colors.textoP },
  cardEsp: { fontSize: 12, color: colors.textoS },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  badgeTexto: { fontSize: 11, fontWeight: '600' },
  cardBottom: { flexDirection: 'row', gap: 16 },
  cardFecha: { fontSize: 13, color: colors.textoS },
  cardHora: { fontSize: 13, color: colors.textoS },
  cardMotivo: { fontSize: 12, color: colors.textoClaro, fontStyle: 'italic' },
})
