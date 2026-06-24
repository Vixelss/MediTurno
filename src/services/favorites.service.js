import { supabase } from './supabase'

async function agregarPerfilesAMedicos(medicos) {
  if (!medicos.length) return medicos
  const ids = medicos.map(m => m.id)
  const { data } = await supabase.from('perfiles').select('id, nombre, apellido').in('id', ids)
  const mapa = Object.fromEntries((data ?? []).map(p => [p.id, p]))
  return medicos.map(m => ({ ...m, perfil: mapa[m.id] ?? null }))
}

export async function getFavoritos(pacienteId) {
  const { data, error } = await supabase
    .from('favoritos')
    .select(`
      id, medico_id,
      medicos(
        id, foto_url, genero, anios_experiencia, calificacion_promedio, verificado,
        especialidades(nombre),
        consultorios(precio_consulta, activo)
      )
    `)
    .eq('paciente_id', pacienteId)
    .order('id', { ascending: false })
  if (error) throw error

  const medicos = (data ?? []).map(f => f.medicos).filter(Boolean)
  const conPerfiles = await agregarPerfilesAMedicos(medicos)
  const perfilMapa = Object.fromEntries(conPerfiles.map(m => [m.id, m]))

  return (data ?? []).map(f => ({
    ...f,
    medicos: f.medicos
      ? {
          ...(perfilMapa[f.medicos.id] ?? f.medicos),
          consultorio:
            (f.medicos.consultorios ?? []).find(c => c.activo) ??
            (f.medicos.consultorios ?? [])[0] ?? null,
        }
      : null,
  }))
}

export async function isFavorito(pacienteId, medicoId) {
  const { data } = await supabase
    .from('favoritos')
    .select('id')
    .eq('paciente_id', pacienteId)
    .eq('medico_id', medicoId)
    .maybeSingle()
  return !!data
}

export async function toggleFavorito(pacienteId, medicoId) {
  const esFav = await isFavorito(pacienteId, medicoId)
  if (esFav) {
    await supabase.from('favoritos').delete().eq('paciente_id', pacienteId).eq('medico_id', medicoId)
    return false
  } else {
    await supabase.from('favoritos').insert({ paciente_id: pacienteId, medico_id: medicoId })
    return true
  }
}
