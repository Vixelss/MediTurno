import { supabase } from './supabase'

async function agregarPerfiles(medicos) {
  if (!medicos.length) return medicos
  const ids = medicos.map(m => m.id)
  const { data: perfilesData } = await supabase
    .from('perfiles')
    .select('id, nombre, apellido')
    .in('id', ids)
  const mapa = Object.fromEntries((perfilesData ?? []).map(p => [p.id, p]))
  return medicos.map(m => ({ ...m, perfil: mapa[m.id] ?? null }))
}

export async function getMedicos({ especialidad_id, genero, nombre } = {}) {
  let query = supabase
    .from('medicos')
    .select('id, genero, descripcion, anios_experiencia, foto_url, calificacion_promedio, dias_atencion, hora_inicio, hora_fin, especialidad_id, especialidades(id, nombre)')
    .eq('activo', true)
    .order('calificacion_promedio', { ascending: false })

  if (especialidad_id) query = query.eq('especialidad_id', especialidad_id)
  if (genero)          query = query.eq('genero', genero)

  const { data, error } = await query
  if (error) throw error

  let resultado = await agregarPerfiles(data)

  if (nombre) {
    const filtro = nombre.toLowerCase()
    resultado = resultado.filter(m => {
      const nc = `${m.perfil?.nombre ?? ''} ${m.perfil?.apellido ?? ''}`.toLowerCase()
      return nc.includes(filtro)
    })
  }

  return resultado
}

export async function getMedicoById(id) {
  const { data, error } = await supabase
    .from('medicos')
    .select('id, genero, descripcion, anios_experiencia, foto_url, calificacion_promedio, dias_atencion, hora_inicio, hora_fin, especialidades(id, nombre)')
    .eq('id', id)
    .single()
  if (error) throw error
  const [conPerfil] = await agregarPerfiles([data])
  return conPerfil
}

export async function getEspecialidades() {
  const { data, error } = await supabase
    .from('especialidades')
    .select('id, nombre')
    .order('nombre')
  if (error) throw error
  return data
}
