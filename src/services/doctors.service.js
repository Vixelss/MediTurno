import { supabase } from './supabase'

async function agregarPerfiles(medicos) {
  if (!medicos.length) return medicos
  const ids = medicos.map(m => m.id)
  const { data: perfilesData } = await supabase
    .from('perfiles')
    .select('id, nombre, apellido, foto_url')
    .in('id', ids)
  const mapa = Object.fromEntries((perfilesData ?? []).map(p => [p.id, p]))
  return medicos.map(m => ({ ...m, perfil: mapa[m.id] ?? null }))
}

function pickConsultorio(consultorios) {
  if (!consultorios?.length) return null
  return consultorios.find(c => c.activo) ?? consultorios[0]
}

export async function getMedicos({ especialidad_id, genero, nombre, soloVerificados, precioRango } = {}) {
  let query = supabase
    .from('medicos')
    .select(`
      id, genero, descripcion, anios_experiencia, foto_url, calificacion_promedio,
      dias_atencion, hora_inicio, hora_fin, especialidad_id, verificado,
      especialidades(id, nombre),
      consultorios(id, precio_consulta, activo)
    `)
    .eq('activo', true)
    .order('calificacion_promedio', { ascending: false })

  if (especialidad_id) query = query.eq('especialidad_id', especialidad_id)
  if (genero)          query = query.eq('genero', genero)
  if (soloVerificados) query = query.eq('verificado', true)

  const { data, error } = await query
  if (error) throw error

  let resultado = await agregarPerfiles(
    data.map(m => ({ ...m, consultorio: pickConsultorio(m.consultorios) }))
  )

  if (nombre) {
    const filtro = nombre.toLowerCase()
    resultado = resultado.filter(m => {
      const nc = `${m.perfil?.nombre ?? ''} ${m.perfil?.apellido ?? ''}`.toLowerCase()
      return nc.includes(filtro)
    })
  }

  if (precioRango && precioRango !== 'todos') {
    resultado = resultado.filter(m => {
      const p = m.consultorio?.precio_consulta
      if (p == null) return false
      if (precioRango === 'bajo')  return p <= 30
      if (precioRango === 'medio') return p > 30 && p <= 70
      if (precioRango === 'alto')  return p > 70
      return true
    })
  }

  const hoy = new Date()
  const fechaHoy = hoy.toISOString().split('T')[0]
  const finSemana = new Date(hoy)
  finSemana.setDate(hoy.getDate() + 7)
  const fechaFin = finSemana.toISOString().split('T')[0]

  const ids = resultado.map(m => m.id)
  if (ids.length) {
    const { data: horarios } = await supabase
      .from('horarios_disponibles')
      .select('medico_id')
      .in('medico_id', ids)
      .eq('disponible', true)
      .gte('fecha', fechaHoy)
      .lte('fecha', fechaFin)
    const disponibles = new Set((horarios ?? []).map(h => h.medico_id))
    resultado = resultado.map(m => ({ ...m, disponibleEstaSemana: disponibles.has(m.id) }))
  }

  return resultado
}

export async function getMedicoById(id) {
  const { data, error } = await supabase
    .from('medicos')
    .select(`
      id, genero, descripcion, trayectoria, anios_experiencia, foto_url,
      calificacion_promedio, dias_atencion, hora_inicio, hora_fin, verificado,
      especialidades(id, nombre),
      consultorios(id, nombre, direccion, ciudad, latitud, longitud, telefono, precio_consulta, activo)
    `)
    .eq('id', id)
    .single()
  if (error) throw error
  const [conPerfil] = await agregarPerfiles([data])
  return { ...conPerfil, consultorio: pickConsultorio(data.consultorios) }
}

export async function getEspecialidades() {
  const { data, error } = await supabase
    .from('especialidades')
    .select('id, nombre')
    .order('nombre')
  if (error) throw error
  return data
}

export async function getMedicosRecientes(pacienteId) {
  const { data, error } = await supabase
    .from('citas')
    .select('medico_id, medicos(id, foto_url, genero, calificacion_promedio, verificado, especialidades(nombre))')
    .eq('paciente_id', pacienteId)
    .not('medico_id', 'is', null)
    .order('created_at', { ascending: false })
    .limit(20)
  if (error) return []

  const seen = new Set()
  const unicos = []
  for (const c of (data ?? [])) {
    if (c.medico_id && !seen.has(c.medico_id) && c.medicos) {
      seen.add(c.medico_id)
      unicos.push(c.medicos)
    }
  }

  const slice = unicos.slice(0, 5)
  if (!slice.length) return []
  return await agregarPerfiles(slice)
}
