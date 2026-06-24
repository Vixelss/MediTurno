import { supabase } from './supabase'

export async function getNotificaciones(userId) {
  const { data, error } = await supabase
    .from('notificaciones')
    .select('id, titulo, mensaje, tipo, leida, cita_id, created_at')
    .eq('usuario_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function marcarLeida(notifId) {
  const { error } = await supabase
    .from('notificaciones')
    .update({ leida: true })
    .eq('id', notifId)
  if (error) throw error
}

export async function marcarTodasLeidas(userId) {
  const { error } = await supabase
    .from('notificaciones')
    .update({ leida: true })
    .eq('usuario_id', userId)
    .eq('leida', false)
  if (error) throw error
}

export async function getUnreadCount(userId) {
  const { count } = await supabase
    .from('notificaciones')
    .select('id', { count: 'exact', head: true })
    .eq('usuario_id', userId)
    .eq('leida', false)
  return count ?? 0
}
