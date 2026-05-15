import { supabase } from './supabase'

export async function getHorariosDisponibles(medicoId, fecha) {
  const { data, error } = await supabase
    .from('horarios_disponibles')
    .select('id, hora_inicio, hora_fin, disponible')
    .eq('medico_id', medicoId)
    .eq('fecha', fecha)
    .eq('disponible', true)
    .order('hora_inicio')
  if (error) throw error
  return data
}

export async function crearCita({ pacienteId, medicoId, horarioId, motivo, paraOtraPersona, nombrePacienteReal, edadPaciente, generoPaciente }) {
  // Reserva atómica: marca disponible=false solo si sigue en true
  const { data: horario, error: horarioError } = await supabase
    .from('horarios_disponibles')
    .update({ disponible: false })
    .eq('id', horarioId)
    .eq('disponible', true)
    .select('id')
    .single()

  if (horarioError || !horario) {
    throw new Error('Este horario ya fue tomado. Por favor elige otro.')
  }

  const { data: cita, error: citaError } = await supabase
    .from('citas')
    .insert({
      paciente_id: pacienteId,
      medico_id: medicoId,
      horario_id: horarioId,
      motivo,
      para_otra_persona: paraOtraPersona ?? false,
      nombre_paciente_real: nombrePacienteReal ?? null,
      edad_paciente: edadPaciente ?? null,
      genero_paciente: generoPaciente ?? null,
      estado: 'confirmada',
    })
    .select('id')
    .single()

  if (citaError) throw citaError

  const { error: notifError } = await supabase.from('notificaciones').insert({
    usuario_id: pacienteId,
    titulo: 'Cita confirmada',
    mensaje: 'Tu cita ha sido confirmada exitosamente.',
    tipo: 'cita_confirmada',
    leida: false,
    cita_id: cita.id,
  })
  if (notifError) throw notifError

  return cita
}

export async function getCitaById(citaId) {
  const { data, error } = await supabase
    .from('citas')
    .select(`
      id, estado, motivo, para_otra_persona, nombre_paciente_real,
      edad_paciente, genero_paciente, created_at,
      horarios_disponibles (fecha, hora_inicio, hora_fin),
      medicos (id, foto_url, genero, especialidades (nombre))
    `)
    .eq('id', citaId)
    .single()
  if (error) throw error

  if (data.medicos?.id) {
    const { data: perfData } = await supabase
      .from('perfiles')
      .select('id, nombre, apellido')
      .eq('id', data.medicos.id)
      .single()
    return { ...data, medicos: { ...data.medicos, perfil: perfData ?? null } }
  }
  return data
}

export async function getCitasPaciente(pacienteId) {
  const { data, error } = await supabase
    .from('citas')
    .select(`
      id, estado, motivo, para_otra_persona, nombre_paciente_real,
      edad_paciente, genero_paciente, created_at,
      horarios_disponibles (fecha, hora_inicio, hora_fin),
      medicos (id, foto_url, genero, especialidades (nombre))
    `)
    .eq('paciente_id', pacienteId)
    .order('created_at', { ascending: false })
  if (error) throw error

  // Merge perfiles de médicos en query separada (no hay FK directo medicos→perfiles)
  const medicoIds = [...new Set(data.map(c => c.medicos?.id).filter(Boolean))]
  let perfilMapa = {}
  if (medicoIds.length) {
    const { data: perfs } = await supabase
      .from('perfiles')
      .select('id, nombre, apellido')
      .in('id', medicoIds)
    perfilMapa = Object.fromEntries((perfs ?? []).map(p => [p.id, p]))
  }

  return data.map(c => ({
    ...c,
    medicos: c.medicos ? { ...c.medicos, perfil: perfilMapa[c.medicos.id] ?? null } : null,
  }))
}

export async function reagendarCita(citaOriginalId, { pacienteId, medicoId, nuevoHorarioId }) {
  // Reserva atómica del nuevo horario
  const { data: horario, error: horarioError } = await supabase
    .from('horarios_disponibles')
    .update({ disponible: false })
    .eq('id', nuevoHorarioId)
    .eq('disponible', true)
    .select('id')
    .single()

  if (horarioError || !horario) {
    throw new Error('Este horario ya fue tomado. Por favor elige otro.')
  }

  // Obtener datos de la cita original
  const { data: citaOrig } = await supabase
    .from('citas')
    .select('horario_id, motivo, para_otra_persona, nombre_paciente_real, edad_paciente, genero_paciente')
    .eq('id', citaOriginalId)
    .single()

  // Cambiar estado de la cita original a reprogramada
  await supabase.from('citas').update({ estado: 'reprogramada' }).eq('id', citaOriginalId)

  // Liberar horario original
  await supabase.from('horarios_disponibles').update({ disponible: true }).eq('id', citaOrig.horario_id)

  // Crear nueva cita
  const { data: nuevaCita, error: citaError } = await supabase
    .from('citas')
    .insert({
      paciente_id: pacienteId,
      medico_id: medicoId,
      horario_id: nuevoHorarioId,
      motivo: citaOrig.motivo,
      para_otra_persona: citaOrig.para_otra_persona ?? false,
      nombre_paciente_real: citaOrig.nombre_paciente_real ?? null,
      edad_paciente: citaOrig.edad_paciente ?? null,
      genero_paciente: citaOrig.genero_paciente ?? null,
      estado: 'confirmada',
      cita_original_id: citaOriginalId,
    })
    .select('id')
    .single()

  if (citaError) throw citaError

  // Registrar en cambios_cita
  await supabase.from('cambios_cita').insert({
    cita_id: citaOriginalId,
    tipo: 'reprogramacion',
    motivo_tipo: 'reprogramacion',
    motivo_detalle: null,
    realizado_por: pacienteId,
  })

  // Notificación
  await supabase.from('notificaciones').insert({
    usuario_id: pacienteId,
    titulo: 'Cita reprogramada',
    mensaje: 'Tu cita ha sido reprogramada exitosamente.',
    tipo: 'cita_reprogramada',
    leida: false,
    cita_id: nuevaCita.id,
  })

  return nuevaCita
}

export async function cancelarCita(citaId, { motivoTipo, motivoDetalle, realizadoPor }) {
  // Obtener horario_id para liberarlo
  const { data: cita } = await supabase
    .from('citas')
    .select('horario_id, paciente_id')
    .eq('id', citaId)
    .single()

  const { error } = await supabase
    .from('citas')
    .update({ estado: 'cancelada' })
    .eq('id', citaId)
  if (error) throw error

  // Liberar horario
  await supabase
    .from('horarios_disponibles')
    .update({ disponible: true })
    .eq('id', cita.horario_id)

  // Registrar cambio
  await supabase.from('cambios_cita').insert({
    cita_id: citaId,
    tipo: 'cancelacion',
    motivo_tipo: motivoTipo,
    motivo_detalle: motivoDetalle ?? null,
    realizado_por: realizadoPor,
  })

  await supabase.from('notificaciones').insert({
    usuario_id: cita.paciente_id,
    titulo: 'Cita cancelada',
    mensaje: 'Tu cita ha sido cancelada.',
    tipo: 'cita_cancelada',
    leida: false,
    cita_id: citaId,
  })
}
