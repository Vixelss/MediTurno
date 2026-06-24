import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, parseISO } from 'date-fns'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { getNotificaciones, marcarLeida, marcarTodasLeidas } from '../../services/notifications.service'
import { useAuth } from '../../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { getDateLocale } from '../../i18n'

const TIPO_COLOR = {
  cita_confirmada:   colors.exito,
  cita_cancelada:    colors.error,
  cita_reprogramada: colors.advertencia,
  recordatorio:      colors.primario,
}

const TIPO_ICONO = {
  cita_confirmada:   'checkmark-circle',
  cita_cancelada:    'close-circle',
  cita_reprogramada: 'refresh-circle',
  recordatorio:      'notifications',
}

function NotifCard({ notif, onPress }) {
  const color = TIPO_COLOR[notif.tipo] ?? colors.primario
  const iconName = TIPO_ICONO[notif.tipo] ?? 'notifications'
  const fecha = notif.created_at
    ? format(parseISO(notif.created_at), "d MMM · HH:mm", { locale: getDateLocale() })
    : ''

  return (
    <TouchableOpacity
      style={[styles.card, !notif.leida && styles.cardNoLeida]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[styles.iconoWrap, { backgroundColor: color + '20' }]}>
        <Ionicons name={iconName} size={22} color={color} />
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={[styles.cardTitulo, notif.leida && styles.textoLeido]} numberOfLines={1}>
            {notif.titulo}
          </Text>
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
  const { t } = useTranslation()
  const [notifs, setNotifs] = useState([])
  const [cargando, setCargando] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const cargar = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setCargando(true)
    try {
      const data = await getNotificaciones(session.user.id)
      setNotifs(data)
    } catch {
      setNotifs([])
    } finally {
      setCargando(false)
      setRefreshing(false)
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
        <View style={styles.headerLeft}>
          <Text style={styles.titulo}>{t('notificaciones')}</Text>
          {sinLeer > 0 && (
            <View style={styles.badgeCount}>
              <Text style={styles.badgeCountTexto}>{sinLeer}</Text>
            </View>
          )}
        </View>
        {sinLeer > 0 && (
          <TouchableOpacity onPress={handleMarcarTodas} style={styles.marcarBtn}>
            <Ionicons name="checkmark-done-outline" size={16} color={colors.primario} />
            <Text style={styles.marcarLink}>{t('marcar_leidas')}</Text>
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
              <Ionicons name="notifications-outline" size={44} color={colors.textoClaro} />
              <Text style={styles.vacioTexto}>{t('sin_notificaciones')}</Text>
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
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14,
    backgroundColor: colors.fondo, borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.textoP },
  badgeCount: {
    backgroundColor: colors.error,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 1,
    minWidth: 20,
    alignItems: 'center',
  },
  badgeCountTexto: { color: colors.fondo, fontSize: 11, fontWeight: '700' },
  marcarBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  marcarLink: { fontSize: 13, color: colors.primario, fontWeight: '600' },

  lista: { padding: 16, gap: 10 },
  vacio: { alignItems: 'center', paddingTop: 60, gap: 12 },
  vacioTexto: { fontSize: 15, color: colors.textoS },

  card: {
    flexDirection: 'row', gap: 12, padding: 16,
    backgroundColor: colors.fondo, borderRadius: 12,
    borderWidth: 1, borderColor: colors.borde,
    shadowColor: colors.textoP,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  cardNoLeida: { backgroundColor: colors.primarioClaro, borderColor: colors.primario + '50' },
  iconoWrap: {
    width: 46, height: 46, borderRadius: 23,
    justifyContent: 'center', alignItems: 'center',
    flexShrink: 0,
  },
  cardBody: { flex: 1, gap: 3 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  cardTitulo: { fontSize: 14, fontWeight: '700', color: colors.textoP, flex: 1, marginRight: 6 },
  textoLeido: { fontWeight: '400', color: colors.textoS },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primario, flexShrink: 0, marginTop: 3 },
  cardMensaje: { fontSize: 13, color: colors.textoS, lineHeight: 19 },
  cardFecha: { fontSize: 11, color: colors.textoClaro, marginTop: 2 },
})
