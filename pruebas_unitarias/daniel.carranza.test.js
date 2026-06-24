/*
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  PRUEBAS UNITARIAS — DANIEL CARRANZA                        ║
 * ║  Módulo: Búsqueda y Perfil de Médicos                       ║
 * ║  Fuente: SearchDoctorsScreen, DoctorProfileScreen,          ║
 * ║          doctors.service.js                                 ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

// ── Funciones extraídas del módulo de búsqueda de médicos ────────

function formatearNombreMedico(genero, nombre, apellido) {
  const titulo = genero === 'femenino' ? 'Dra.' : 'Dr.'
  return `${titulo} ${nombre} ${apellido}`.trim()
}

function filtrarMedicosPorPrecio(medicos, rango) {
  if (!rango || rango === 'todos') return medicos
  return medicos.filter(({ precio }) => {
    if (rango === 'bajo')  return precio <= 30
    if (rango === 'medio') return precio > 30 && precio <= 70
    if (rango === 'alto')  return precio > 70
    return true
  })
}

function filtrarMedicosPorNombre(medicos, texto) {
  if (!texto) return medicos
  const filtro = texto.toLowerCase()
  return medicos.filter(m =>
    `${m.nombre} ${m.apellido}`.toLowerCase().includes(filtro)
  )
}

function formatearCalificacion(valor) {
  if (valor == null || isNaN(Number(valor))) return '—'
  return Number(valor).toFixed(1)
}

function medicoEstaDisponibleEstaSemana(medico) {
  return medico.disponibleEstaSemana === true
}

// Dataset compartido de médicos de prueba
const MEDICOS_MOCK = [
  { id: '1', nombre: 'Carlos', apellido: 'Torres', precio: 25,  disponibleEstaSemana: true },
  { id: '2', nombre: 'Ana',    apellido: 'Vega',   precio: 50,  disponibleEstaSemana: false },
  { id: '3', nombre: 'Luis',   apellido: 'Ríos',   precio: 85,  disponibleEstaSemana: true },
]

// ── PRUEBA 11: Título masculino ──────────────────────────────────
describe('formatearNombreMedico — género masculino', () => {
  test('"masculino" + "Carlos Torres" → "Dr. Carlos Torres"', () => {
    expect(formatearNombreMedico('masculino', 'Carlos', 'Torres')).toBe('Dr. Carlos Torres')
  })
})

// ── PRUEBA 12: Título femenino ───────────────────────────────────
describe('formatearNombreMedico — género femenino', () => {
  test('"femenino" + "Ana Vega" → "Dra. Ana Vega"', () => {
    expect(formatearNombreMedico('femenino', 'Ana', 'Vega')).toBe('Dra. Ana Vega')
  })
})

// ── PRUEBA 13: Filtro por precio bajo (≤ 30) ─────────────────────
describe('filtrarMedicosPorPrecio — rango "bajo"', () => {
  test('Solo retorna médicos con precio ≤ 30 (Dr. Torres, $25)', () => {
    const resultado = filtrarMedicosPorPrecio(MEDICOS_MOCK, 'bajo')
    expect(resultado).toHaveLength(1)
    expect(resultado[0].apellido).toBe('Torres')
  })
})

// ── PRUEBA 14: Búsqueda por nombre insensible a mayúsculas ───────
describe('filtrarMedicosPorNombre — búsqueda parcial', () => {
  test('"vega" en minúsculas encuentra a "Ana Vega"', () => {
    const resultado = filtrarMedicosPorNombre(MEDICOS_MOCK, 'vega')
    expect(resultado).toHaveLength(1)
    expect(resultado[0].nombre).toBe('Ana')
  })
})

// ── PRUEBA 15: Calificación con decimales ────────────────────────
describe('formatearCalificacion — redondeo a 1 decimal', () => {
  test('4.6666 se muestra como "4.7" en la estrella de valoración', () => {
    expect(formatearCalificacion(4.6666)).toBe('4.7')
  })
})
