import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'
import { Platform } from 'react-native'
import { supabase } from './supabase'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
})

export async function registrarPushToken(userId) {
  if (!Device.isDevice) return null

  const { status: existing } = await Notifications.getPermissionsAsync()
  let finalStatus = existing
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync()
    finalStatus = status
  }
  if (finalStatus !== 'granted') return null

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('citas', {
      name: 'Recordatorios de citas',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    })
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data

  await supabase
    .from('perfiles')
    .update({ push_token: token })
    .eq('id', userId)

  return token
}

export async function programarRecordatorio(cita) {
  const { horarios_disponibles, medicos } = cita
  if (!horarios_disponibles?.fecha || !horarios_disponibles?.hora_inicio) return

  const [h, m] = horarios_disponibles.hora_inicio.split(':').map(Number)
  const fechaCita = new Date(horarios_disponibles.fecha)
  fechaCita.setHours(h, m, 0, 0)

  const nombreMedico = medicos?.perfiles
    ? `Dr. ${medicos.perfiles.nombre} ${medicos.perfiles.apellido}`
    : 'tu médico'

  const notifBase = {
    sound: 'default',
    channelId: 'citas',
  }

  // Recordatorio 24 horas antes
  const hace24h = new Date(fechaCita.getTime() - 24 * 60 * 60 * 1000)
  if (hace24h > new Date()) {
    await Notifications.scheduleNotificationAsync({
      content: {
        ...notifBase,
        title: 'Cita médica mañana',
        body: `Recuerda tu cita con ${nombreMedico} mañana a las ${horarios_disponibles.hora_inicio.slice(0, 5)}.`,
        data: { citaId: cita.id },
      },
      trigger: hace24h,
    })
  }

  // Recordatorio 1 hora antes
  const hace1h = new Date(fechaCita.getTime() - 60 * 60 * 1000)
  if (hace1h > new Date()) {
    await Notifications.scheduleNotificationAsync({
      content: {
        ...notifBase,
        title: 'Tu cita es en 1 hora',
        body: `Cita con ${nombreMedico} a las ${horarios_disponibles.hora_inicio.slice(0, 5)}. Asegúrate de tener tu QR listo.`,
        data: { citaId: cita.id },
      },
      trigger: hace1h,
    })
  }
}

export async function cancelarRecordatorios(citaId) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync()
  for (const n of scheduled) {
    if (n.content.data?.citaId === citaId) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier)
    }
  }
}
