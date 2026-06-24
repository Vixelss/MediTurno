
import { supabase } from './supabase'

export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data
}

export async function register({ nombre, apellido, email, celular, fecha_nacimiento, password, tipo_documento, numero_documento }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { nombre, apellido, celular, fecha_nacimiento, tipo_documento, numero_documento },
    },
  })
  if (error) throw error

  if (data.user) {
    const { error: perfilError } = await supabase.rpc('registrar_paciente', {
      p_id: data.user.id,
      p_nombre: nombre,
      p_apellido: apellido,
      p_celular: celular,
      p_fecha_nacimiento: fecha_nacimiento,
      p_tipo_documento: tipo_documento,
      p_numero_documento: numero_documento,
    })
    if (perfilError) throw perfilError
  }

  // Sign out immediately so the auto-session doesn't bypass email confirmation
  await supabase.auth.signOut()

  return data
}

export async function recoverPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email)
  if (error) throw error
}

export async function logout() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}