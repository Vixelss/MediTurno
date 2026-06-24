/*
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  PRUEBAS UNITARIAS — JORDY NOGALES                          ║
 * ║  Módulo: Reseñas y Calificaciones                           ║
 * ║  Fuente: ReviewScreen, reviews.service.js, i18n/es.js       ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

// ── Funciones extraídas del módulo de reseñas ────────────────────

function reseniaEsEnviable(estrellas) {
  return typeof estrellas === 'number' && estrellas >= 1 && estrellas <= 5
}

function etiquetaSegunEstrellas(estrellas) {
  const mapa = {
    1: 'Malo',
    2: 'Regular',
    3: 'Bueno',
    4: 'Muy bueno',
    5: 'Excelente',
  }
  return mapa[estrellas] ?? null
}

// Lógica de reviews.service.js línea 39: comentario?.trim() || null
function limpiarComentario(comentario) {
  return comentario?.trim() || null
}

function calcularPromedioCalificaciones(listaEstrellas) {
  if (!listaEstrellas || listaEstrellas.length === 0) return 0
  const suma = listaEstrellas.reduce((acc, n) => acc + n, 0)
  return Math.round((suma / listaEstrellas.length) * 10) / 10
}

function comentarioExcedeMaximo(comentario, maxLength) {
  return (comentario || '').length > maxLength
}

// ── PRUEBA 16: Envío bloqueado sin estrellas seleccionadas ───────
describe('reseniaEsEnviable — validación antes de enviar', () => {
  test('0 estrellas bloquea el envío; 4 estrellas lo permite', () => {
    expect(reseniaEsEnviable(0)).toBe(false)
    expect(reseniaEsEnviable(4)).toBe(true)
  })
})

// ── PRUEBA 17: Etiqueta descriptiva según puntaje ────────────────
describe('etiquetaSegunEstrellas — texto bajo las estrellas', () => {
  test('1 estrella → "Malo"  y  5 estrellas → "Excelente"', () => {
    expect(etiquetaSegunEstrellas(1)).toBe('Malo')
    expect(etiquetaSegunEstrellas(5)).toBe('Excelente')
  })
})

// ── PRUEBA 18: Comentario vacío se guarda como null ──────────────
describe('limpiarComentario — cadena vacía', () => {
  test('Cadena vacía "" se convierte en null antes de guardar en BD', () => {
    expect(limpiarComentario('')).toBeNull()
  })
})

// ── PRUEBA 19: Comentario con espacios se limpia ─────────────────
describe('limpiarComentario — espacios en blanco', () => {
  test('"  Muy buen médico  " se guarda como "Muy buen médico" sin espacios', () => {
    expect(limpiarComentario('  Muy buen médico  ')).toBe('Muy buen médico')
  })
})

// ── PRUEBA 20: Promedio de calificaciones del médico ─────────────
describe('calcularPromedioCalificaciones — media de reseñas', () => {
  test('[5, 4, 3, 5, 4] da un promedio de 4.2 que se muestra en el perfil', () => {
    expect(calcularPromedioCalificaciones([5, 4, 3, 5, 4])).toBe(4.2)
  })
})
