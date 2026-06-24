import { supabase } from './supabase'

export async function getConversaciones(pacienteId) {
  const { data: mensajesData } = await supabase
    .from('mensajes')
    .select('cita_id, created_at')
    .order('created_at', { ascending: false })

  // Mapa cita_id → fecha del último mensaje (el primero al venir ordenado desc)
  const ultimoMsjMapa = {}
  const citaIdsConMsj = []
  for (const m of (mensajesData ?? [])) {
    if (!(m.cita_id in ultimoMsjMapa)) {
      ultimoMsjMapa[m.cita_id] = m.created_at
      citaIdsConMsj.push(m.cita_id)
    }
  }

  const { data: citas, error } = await supabase
    .from('citas')
    .select(`
      id, estado, created_at, motivo,
      medicos(id, foto_url, genero, especialidades(nombre)),
      horarios_disponibles(fecha, hora_inicio, hora_fin)
    `)
    .eq('paciente_id', pacienteId)
    .in('estado', ['confirmada', 'completada'])
    .order('created_at', { ascending: false })

  if (error) return []

  const medicoIds = [...new Set((citas ?? []).map(c => c.medicos?.id).filter(Boolean))]
  let perfilMapa = {}
  if (medicoIds.length) {
    const { data: perfs } = await supabase
      .from('perfiles')
      .select('id, nombre, apellido')
      .in('id', medicoIds)
    perfilMapa = Object.fromEntries((perfs ?? []).map(p => [p.id, p]))
  }

  return (citas ?? []).map(c => ({
    ...c,
    medicos: c.medicos ? { ...c.medicos, perfil: perfilMapa[c.medicos.id] ?? null } : null,
    tieneMensajes: citaIdsConMsj.includes(c.id),
    ultimoMensaje: ultimoMsjMapa[c.id] ?? null,
  }))
}

export async function getMensajes(citaId) {
  const { data, error } = await supabase
    .from('mensajes')
    .select('id, contenido, remitente_id, leido, created_at')
    .eq('cita_id', citaId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function enviarMensaje(citaId, remitenteId, contenido) {
  const { data, error } = await supabase
    .from('mensajes')
    .insert({ cita_id: citaId, remitente_id: remitenteId, contenido, leido: false })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function marcarMensajesLeidos(citaId, receptorId) {
  await supabase
    .from('mensajes')
    .update({ leido: true })
    .eq('cita_id', citaId)
    .neq('remitente_id', receptorId)
    .eq('leido', false)
}

export function suscribirMensajes(citaId, onNuevo) {
  return supabase
    .channel(`chat:${citaId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'mensajes',
      filter: `cita_id=eq.${citaId}`,
    }, payload => onNuevo(payload.new))
    .subscribe()
}
