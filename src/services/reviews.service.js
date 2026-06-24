import { supabase } from './supabase'

export async function getCalificacionesMedico(medicoId) {
  const { data, error } = await supabase
    .from('calificaciones')
    .select('id, estrellas, comentario, created_at, paciente_id')
    .eq('medico_id', medicoId)
    .order('created_at', { ascending: false })
  if (error) return []

  const ids = (data ?? []).map(c => c.paciente_id).filter(Boolean)
  if (!ids.length) return data ?? []

  const { data: perfs } = await supabase
    .from('perfiles')
    .select('id, nombre, apellido, foto_url')
    .in('id', ids)
  const mapa = Object.fromEntries((perfs ?? []).map(p => [p.id, p]))
  return (data ?? []).map(c => ({ ...c, paciente: mapa[c.paciente_id] ?? null }))
}

export async function getCalificacionByCita(citaId) {
  const { data } = await supabase
    .from('calificaciones')
    .select('*')
    .eq('cita_id', citaId)
    .maybeSingle()
  return data
}

export async function crearCalificacion({ citaId, pacienteId, medicoId, estrellas, comentario }) {
  const { data, error } = await supabase
    .from('calificaciones')
    .insert({
      cita_id: citaId,
      paciente_id: pacienteId,
      medico_id: medicoId,
      estrellas,
      comentario: comentario?.trim() || null,
    })
    .select()
    .single()
  if (error) throw error
  return data
}
