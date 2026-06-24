// Validación de documentos de identidad.
// Soporta cédula ecuatoriana (algoritmo módulo 10), pasaporte y RUC.

export const TIPOS_DOCUMENTO = ['cedula', 'pasaporte', 'ruc']

// Cédula ecuatoriana: 10 dígitos y provincia válida (01-24).
// Nota: por ser app de prueba NO se valida el dígito verificador (módulo 10).
export function validarCedula(valor) {
  if (!/^\d{10}$/.test(valor)) return false
  const provincia = parseInt(valor.slice(0, 2), 10)
  return provincia >= 1 && provincia <= 24
}

// RUC: 13 dígitos (los primeros 10 suelen ser una cédula válida + "001").
export function validarRuc(valor) {
  return /^\d{13}$/.test(valor)
}

// Pasaporte: alfanumérico, mínimo 5 caracteres.
export function validarPasaporte(valor) {
  return /^[A-Za-z0-9]{5,}$/.test(valor)
}

// Celular ecuatoriano: móvil de 10 dígitos que empieza en 09 (ej. 0991234567).
// Acepta también el formato internacional +593 9XXXXXXXX / 593 9XXXXXXXX.
export function validarCelularEC(valor) {
  const v = (valor ?? '').replace(/[\s\-().]/g, '')
  if (/^09\d{8}$/.test(v)) return true
  if (/^\+?5939\d{8}$/.test(v)) return true
  return false
}

// Fecha máxima de nacimiento permitida para tener al menos `minimo` años (default 18).
export function fechaMaximaNacimiento(minimo = 18) {
  const hoy = new Date()
  return new Date(hoy.getFullYear() - minimo, hoy.getMonth(), hoy.getDate())
}

// ¿La fecha ISO (YYYY-MM-DD) corresponde a alguien de al menos `minimo` años?
export function esMayorDeEdad(fechaISO, minimo = 18) {
  if (!fechaISO) return false
  const [y, m, d] = fechaISO.split('-').map(Number)
  if (!y || !m || !d) return false
  const nac = new Date(y, m - 1, d)
  return nac <= fechaMaximaNacimiento(minimo)
}

// Valida según el tipo. Devuelve { valido: boolean, claveError: string|null }.
export function validarDocumento(tipo, valor) {
  const v = (valor ?? '').trim()
  if (!v) return { valido: false, claveError: 'doc_invalido' }
  if (tipo === 'cedula') {
    return { valido: validarCedula(v), claveError: validarCedula(v) ? null : 'cedula_invalida' }
  }
  if (tipo === 'ruc') {
    return { valido: validarRuc(v), claveError: validarRuc(v) ? null : 'ruc_invalido' }
  }
  if (tipo === 'pasaporte') {
    return { valido: validarPasaporte(v), claveError: validarPasaporte(v) ? null : 'pasaporte_invalido' }
  }
  return { valido: false, claveError: 'doc_invalido' }
}
