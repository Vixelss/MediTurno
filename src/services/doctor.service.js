import { supabase } from './supabase'

// Trae los perfiles de los pacientes en una consulta separada y los devuelve como mapa.
// (Se evita el join embebido `perfiles!citas_paciente_id_fkey`, que no resuelve de forma
//  confiable en PostgREST — el lado del paciente usa este mismo patrón de consulta separada.)
async function mapaPerfilesPacientes(pacienteIds) {
  const ids = [...new Set((pacienteIds ?? []).filter(Boolean))]
  if (!ids.length) return {}
  const { data } = await supabase
    .from('perfiles')
    .select('id, nombre, apellido, foto_url, celular')
    .in('id', ids)
  return Object.fromEntries((data ?? []).map(p => [p.id, p]))
}

export async function getCitasDoctor(medicoId) {
  const { data, error } = await supabase
    .from('citas')
    .select(`
      id, estado, motivo, para_otra_persona, nombre_paciente_real,
      edad_paciente, genero_paciente, created_at, paciente_id,
      horarios_disponibles(fecha, hora_inicio, hora_fin)
    `)
    .eq('medico_id', medicoId)
    .order('created_at', { ascending: false })
  if (error) throw error

  const mapa = await mapaPerfilesPacientes((data ?? []).map(c => c.paciente_id))
  return (data ?? []).map(c => ({ ...c, perfiles: mapa[c.paciente_id] ?? null }))
}

export async function getCitaByIdParaDoctor(citaId) {
  const { data, error } = await supabase
    .from('citas')
    .select(`
      id, estado, motivo, para_otra_persona, nombre_paciente_real,
      edad_paciente, genero_paciente, paciente_id,
      horarios_disponibles(fecha, hora_inicio, hora_fin)
    `)
    .eq('id', citaId)
    .single()
  if (error) throw error

  if (data?.paciente_id) {
    const mapa = await mapaPerfilesPacientes([data.paciente_id])
    return { ...data, perfiles: mapa[data.paciente_id] ?? null }
  }
  return data
}

// Conversaciones del médico (citas confirmadas/completadas) con el perfil del paciente,
// motivo, horario de la cita y la fecha del último mensaje.
export async function getConversacionesDoctor(medicoId) {
  const { data, error } = await supabase
    .from('citas')
    .select(`
      id, estado, paciente_id, motivo,
      horarios_disponibles(fecha, hora_inicio, hora_fin)
    `)
    .eq('medico_id', medicoId)
    .in('estado', ['confirmada', 'completada'])
    .order('created_at', { ascending: false })
  if (error) return []

  const mapa = await mapaPerfilesPacientes((data ?? []).map(c => c.paciente_id))

  // Fecha del último mensaje por cita
  const citaIds = (data ?? []).map(c => c.id)
  const ultimoMsjMapa = {}
  if (citaIds.length) {
    const { data: msjs } = await supabase
      .from('mensajes')
      .select('cita_id, created_at')
      .in('cita_id', citaIds)
      .order('created_at', { ascending: false })
    for (const m of (msjs ?? [])) {
      if (!(m.cita_id in ultimoMsjMapa)) ultimoMsjMapa[m.cita_id] = m.created_at
    }
  }

  return (data ?? []).map(c => ({
    ...c,
    perfiles: mapa[c.paciente_id] ?? null,
    ultimoMensaje: ultimoMsjMapa[c.id] ?? null,
  }))
}

// Datos completos del paciente (para el detalle de cita / resultado del QR).
export async function getPacienteCompleto(pacienteId) {
  const { data } = await supabase
    .from('perfiles')
    .select('id, nombre, apellido, foto_url, celular, fecha_nacimiento, tipo_documento, numero_documento')
    .eq('id', pacienteId)
    .single()
  return data ?? null
}

// Datos profesionales del médico (tabla medicos) + especialidad + consultorio.
export async function getDatosMedico(medicoId) {
  const { data, error } = await supabase
    .from('medicos')
    .select(`
      id, genero, descripcion, trayectoria, anios_experiencia, calificacion_promedio,
      dias_atencion, hora_inicio, hora_fin, verificado, activo,
      especialidades(id, nombre),
      consultorios(id, nombre, direccion, ciudad, telefono, precio_consulta, activo)
    `)
    .eq('id', medicoId)
    .single()
  if (error) throw error
  const consultorio = (data.consultorios ?? []).find(c => c.activo) ?? data.consultorios?.[0] ?? null
  return { ...data, consultorio }
}

// Actualiza campos de la tabla medicos (datos profesionales).
export async function actualizarDatosMedico(medicoId, campos) {
  const { error } = await supabase.from('medicos').update(campos).eq('id', medicoId)
  if (error) throw error
}

export async function marcarCitaCompletada(citaId, medicoId) {
  const { error } = await supabase
    .from('citas')
    .update({ estado: 'completada' })
    .eq('id', citaId)
    .eq('medico_id', medicoId)
    .eq('estado', 'confirmada')
  if (error) throw error

  // Liberar horario
  const { data: cita } = await supabase.from('citas').select('horario_id, paciente_id').eq('id', citaId).single()
  if (cita?.horario_id) {
    await supabase.from('horarios_disponibles').update({ disponible: true }).eq('id', cita.horario_id)
  }

  // Notificación al paciente (sin romper el flujo si falla)
  if (cita?.paciente_id) {
    try {
      await supabase.from('notificaciones').insert({
        usuario_id: cita.paciente_id,
        titulo: 'Cita completada',
        mensaje: 'Tu cita ha sido marcada como completada. Puedes dejar tu reseña.',
        tipo: 'cita_completada',
        leida: false,
        cita_id: citaId,
      })
    } catch {}
  }
}

export async function cancelarCitaPorMedico(citaId, medicoId) {
  const { data: cita } = await supabase
    .from('citas')
    .select('horario_id, paciente_id')
    .eq('id', citaId)
    .single()

  const { error } = await supabase
    .from('citas')
    .update({ estado: 'cancelada' })
    .eq('id', citaId)
    .eq('medico_id', medicoId)
  if (error) throw error

  if (cita?.horario_id) {
    await supabase.from('horarios_disponibles').update({ disponible: true }).eq('id', cita.horario_id)
  }

  // Registrar el cambio (sin romper el flujo si falla)
  try {
    await supabase.from('cambios_cita').insert({
      cita_id: citaId,
      tipo: 'cancelacion',
      motivo_tipo: 'medico',
      motivo_detalle: null,
      realizado_por: medicoId,
    })
  } catch {}

  // Notificación al paciente (sin romper el flujo si falla)
  if (cita?.paciente_id) {
    try {
      await supabase.from('notificaciones').insert({
        usuario_id: cita.paciente_id,
        titulo: 'Cita cancelada por el médico',
        mensaje: 'El médico ha cancelado tu cita. Por favor agenda un nuevo horario.',
        tipo: 'cita_cancelada',
        leida: false,
        cita_id: citaId,
      })
    } catch {}
  }
}

export async function getBloqueos(medicoId) {
  const { data, error } = await supabase
    .from('bloqueos_horario')
    .select('id, fecha, hora_inicio, hora_fin, motivo')
    .eq('medico_id', medicoId)
    .order('fecha', { ascending: true })
  if (error) return []
  return data ?? []
}

// Agenda del médico para un mes: horarios disponibles, citas confirmadas y bloqueos.
// `year` = año completo, `month` = 0-11. Se calcula el estado de cada día/slot en la UI.
export async function getAgendaMedico(medicoId, year, month) {
  const pad = n => String(n).padStart(2, '0')
  const desde = `${year}-${pad(month + 1)}-01`
  const ultimoDia = new Date(year, month + 1, 0).getDate()
  const hasta = `${year}-${pad(month + 1)}-${pad(ultimoDia)}`

  const [hRes, cRes, bRes] = await Promise.all([
    supabase
      .from('horarios_disponibles')
      .select('id, fecha, hora_inicio, hora_fin, disponible')
      .eq('medico_id', medicoId)
      .gte('fecha', desde).lte('fecha', hasta)
      .order('hora_inicio', { ascending: true }),
    supabase
      .from('citas')
      .select('id, horario_id, estado, paciente_id')
      .eq('medico_id', medicoId)
      .eq('estado', 'confirmada'),
    supabase
      .from('bloqueos_horario')
      .select('id, fecha, hora_inicio, hora_fin, motivo')
      .eq('medico_id', medicoId)
      .gte('fecha', desde).lte('fecha', hasta),
  ])

  return {
    horarios: hRes.data ?? [],
    citas: cRes.data ?? [],
    bloqueos: bRes.data ?? [],
  }
}

export async function crearBloqueo(medicoId, { fecha, horaInicio, horaFin, motivo }) {
  // Check for active appointments in this time range
  const { data: citasActivas } = await supabase
    .from('citas')
    .select('id, horarios_disponibles!inner(fecha, hora_inicio)')
    .eq('medico_id', medicoId)
    .eq('estado', 'confirmada')
    .eq('horarios_disponibles.fecha', fecha)
    .gte('horarios_disponibles.hora_inicio', horaInicio)
    .lte('horarios_disponibles.hora_inicio', horaFin)

  if (citasActivas?.length) {
    throw new Error('Tienes citas activas en este horario, cancélalas primero')
  }

  const { data, error } = await supabase
    .from('bloqueos_horario')
    .insert({ medico_id: medicoId, fecha, hora_inicio: horaInicio, hora_fin: horaFin, motivo })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function eliminarBloqueo(bloqueoId) {
  const { error } = await supabase.from('bloqueos_horario').delete().eq('id', bloqueoId)
  if (error) throw error
}

export async function actualizarPerfilMedico(userId, { celular, fotoUrl }) {
  const updates = {}
  if (celular !== undefined) updates.celular = celular
  if (fotoUrl !== undefined) updates.foto_url = fotoUrl
  const { error } = await supabase.from('perfiles').update(updates).eq('id', userId)
  if (error) throw error
}
