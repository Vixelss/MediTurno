/*
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  PRUEBAS UNITARIAS — GABRIEL NARANJO                        ║
 * ║  Módulo: Gestión de Citas (Appointments)                    ║
 * ║  Fuente: AppointmentsScreen, AppointmentDetailScreen,       ║
 * ║          appointments.service.js                            ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

// ── Funciones extraídas del módulo de citas ──────────────────────

function filtrarCitasConfirmadas(citas) {
  return citas.filter(c => c.estado === 'confirmada')
}

function formatearHoraCita(horaCompleta) {
  if (!horaCompleta) return '—'
  return horaCompleta.slice(0, 5)
}

function citaPermiteModificacion(estado) {
  return estado === 'confirmada'
}

function etiquetaEstadoCita(estado) {
  const mapa = {
    confirmada:   'Confirmada',
    completada:   'Completada',
    cancelada:    'Cancelada',
    reprogramada: 'Reprogramada',
  }
  return mapa[estado] ?? estado
}

function contarCitasPorEstado(citas, estado) {
  return citas.filter(c => c.estado === estado).length
}

// Dataset compartido de citas de prueba
const CITAS_MOCK = [
  { id: '1', estado: 'confirmada',   motivo: 'Control' },
  { id: '2', estado: 'cancelada',    motivo: 'Revisión' },
  { id: '3', estado: 'completada',   motivo: 'Consulta general' },
  { id: '4', estado: 'reprogramada', motivo: 'Emergencia' },
]

// ── PRUEBA 6: Solo se listan las citas activas ───────────────────
describe('filtrarCitasConfirmadas — lista de citas mixtas', () => {
  test('De 4 citas con estados distintos, retorna únicamente la confirmada', () => {
    const resultado = filtrarCitasConfirmadas(CITAS_MOCK)
    expect(resultado).toHaveLength(1)
    expect(resultado[0].id).toBe('1')
  })
})

// ── PRUEBA 7: Formato de hora para mostrar en UI ─────────────────
describe('formatearHoraCita — hora con segundos', () => {
  test('"09:30:00" se recorta a "09:30" para mostrar en la tarjeta', () => {
    expect(formatearHoraCita('09:30:00')).toBe('09:30')
  })
})

// ── PRUEBA 8: Manejo de hora nula ────────────────────────────────
describe('formatearHoraCita — hora ausente', () => {
  test('null devuelve "—" como valor de relleno en la UI', () => {
    expect(formatearHoraCita(null)).toBe('—')
  })
})

// ── PRUEBA 9: Solo citas confirmadas son modificables ────────────
describe('citaPermiteModificacion — estados posibles', () => {
  test('"confirmada" → true (puede cancelarse o reprogramarse);  "completada" → false', () => {
    expect(citaPermiteModificacion('confirmada')).toBe(true)
    expect(citaPermiteModificacion('completada')).toBe(false)
  })
})

// ── PRUEBA 10: Etiqueta legible para cada estado ─────────────────
describe('etiquetaEstadoCita — mapeo a texto visible', () => {
  test('"cancelada" se traduce a la etiqueta "Cancelada" en pantalla', () => {
    expect(etiquetaEstadoCita('cancelada')).toBe('Cancelada')
  })
})
