/*
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  PRUEBAS UNITARIAS — ALEX VIVANCO                           ║
 * ║  Módulo: Autenticación y Gestión de Sesión                  ║
 * ║  Fuente: LoginScreen, RegisterScreen, HomeScreen            ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

// ── Funciones extraídas del módulo de autenticación ─────────────

function validarEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim())
}

function validarLongitudPassword(password) {
  return typeof password === 'string' && password.length >= 6
}

function saludoSegunHora(hora) {
  if (hora < 12) return 'Buenos días'
  if (hora < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

function generarInicialAvatar(nombre) {
  return (nombre || 'U')[0].toUpperCase()
}

function nombreCompletoDesde(perfil) {
  if (!perfil) return 'Usuario'
  const nombre = `${perfil.nombre ?? ''} ${perfil.apellido ?? ''}`.trim()
  return nombre || 'Usuario'
}

// ── PRUEBA 1: Email con formato correcto ─────────────────────────
describe('validarEmail — dirección válida', () => {
  test('Acepta "paciente@gmail.com" como correo válido', () => {
    expect(validarEmail('paciente@gmail.com')).toBe(true)
  })
})

// ── PRUEBA 2: Email sin símbolo @ ────────────────────────────────
describe('validarEmail — dirección inválida', () => {
  test('Rechaza "correo-sin-arroba" por no tener @', () => {
    expect(validarEmail('correo-sin-arroba')).toBe(false)
  })
})

// ── PRUEBA 3: Contraseña con longitud suficiente ─────────────────
describe('validarLongitudPassword — contraseña aceptada', () => {
  test('Acepta "mediturno1" porque tiene 9 caracteres (mínimo 6)', () => {
    expect(validarLongitudPassword('mediturno1')).toBe(true)
  })
})

// ── PRUEBA 4: Contraseña demasiado corta ─────────────────────────
describe('validarLongitudPassword — contraseña rechazada', () => {
  test('Rechaza "abc" porque tiene solo 3 caracteres', () => {
    expect(validarLongitudPassword('abc')).toBe(false)
  })
})

// ── PRUEBA 5: Saludo según la hora del día ───────────────────────
describe('saludoSegunHora — franja horaria correcta', () => {
  test('Hora 9 → "Buenos días",  hora 15 → "Buenas tardes",  hora 21 → "Buenas noches"', () => {
    expect(saludoSegunHora(9)).toBe('Buenos días')
    expect(saludoSegunHora(15)).toBe('Buenas tardes')
    expect(saludoSegunHora(21)).toBe('Buenas noches')
  })
})
