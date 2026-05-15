import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { colors } from '../../constants/colors'
import { getNotificaciones, marcarLeida, marcarTodasLeidas } from '../../services/notifications.service'
import { useAuth } from '../../context/AuthContext'

const TIPO_COLOR = {
  cita_confirmada:   colors.exito,
  cita_cancelada:    colors.error,
  cita_reprogramada: colors.advertencia,
  recordatorio:      colors.primario,
}

const TIPO_ICONO = {
  cita_confirmada:   '✅',
  cita_cancelada:    '❌',
  cita_reprogramada: '🔄',
  recordatorio:      '🔔',
}

function NotifCard({ notif, onPress }) {
  const color = TIPO_COLOR[notif.tipo] ?? colors.primario
  const icono = TIPO_ICONO[notif.tipo] ?? '🔔'
  const fecha = notif.created_at
    ? format(parseISO(notif.created_at), "d MMM · HH:mm", { locale: es })
    : ''

  return (
    <TouchableOpacity
      style={[styles.card, notif.leida && styles.cardLeida]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[styles.iconoWrap, { backgroundColor: color + '20' }]}>
        <Text style={styles.icono}>{icono}</Text>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={[styles.cardTitulo, notif.leida && styles.textoLeido]}>{notif.titulo}</Text>
          {!notif.leida && <View style={styles.dot} />}
        </View>
        <Text style={[styles.cardMensaje, notif.leida && styles.textoLeido]} numberOfLines={2}>
          {notif.mensaje}
        </Text>
        <Text style={styles.cardFecha}>{fecha}</Text>
      </View>
    </TouchableOpacity>
  )
}

export default function NotificationsScreen({ navigation }) {
  const { session } = useAuth()
  const [notifs, setNotifs] = useState([])
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const data = await getNotificaciones(session.user.id)
      setNotifs(data)
    } catch {
      setNotifs([])
    } finally {
      setCargando(false)
    }
  }, [session])

  useEffect(() => { cargar() }, [cargar])

  useEffect(() => {
    const unsub = navigation.addListener('focus', cargar)
    return unsub
  }, [navigation, cargar])

  async function handlePress(notif) {
    if (!notif.leida) {
      await marcarLeida(notif.id)
      setNotifs(prev => prev.map(n => n.id === notif.id ? { ...n, leida: true } : n))
    }
    if (notif.cita_id) {
      navigation.navigate('AppointmentsTab', {
        screen: 'AppointmentDetail',
        params: { citaId: notif.cita_id },
      })
    }
  }

  async function handleMarcarTodas() {
    await marcarTodasLeidas(session.user.id)
    setNotifs(prev => prev.map(n => ({ ...n, leida: true })))
  }

  const sinLeer = notifs.filter(n => !n.leida).length

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Notificaciones</Text>
        {sinLeer > 0 && (
          <TouchableOpacity onPress={handleMarcarTodas}>
            <Text style={styles.marcarLink}>Marcar todas leídas</Text>
          </TouchableOpacity>
        )}
      </View>

      {cargando ? (
        <ActivityIndicator style={{ flex: 1 }} color={colors.primario} size="large" />
      ) : (
        <FlatList
          data={notifs}
          keyExtractor={n => n.id}
          contentContainerStyle={styles.lista}
          ListEmptyComponent={
            <View style={styles.vacio}>
              <Text style={styles.vacioTexto}>No tienes notificaciones</Text>
            </View>
          }
          renderItem={({ item }) => (
            <NotifCard notif={item} onPress={() => handlePress(item)} />
          )}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12,
    backgroundColor: colors.fondo, borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP },
  marcarLink: { fontSize: 13, color: colors.primario, fontWeight: '600' },

  lista: { padding: 16, gap: 10 },
  vacio: { alignItems: 'center', paddingTop: 60 },
  vacioTexto: { fontSize: 15, color: colors.textoS },

  card: {
    flexDirection: 'row', gap: 12, padding: 14,
    backgroundColor: colors.fondo, borderRadius: 8,
    borderWidth: 1, borderColor: colors.borde,
  },
  cardLeida: { opacity: 0.6 },
  iconoWrap: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
  },
  icono: { fontSize: 20 },
  cardBody: { flex: 1, gap: 3 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitulo: { fontSize: 14, fontWeight: '700', color: colors.textoP, flex: 1 },
  textoLeido: { fontWeight: '400', color: colors.textoS },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primario },
  cardMensaje: { fontSize: 13, color: colors.textoS, lineHeight: 18 },
  cardFecha: { fontSize: 11, color: colors.textoClaro, marginTop: 2 },
})
