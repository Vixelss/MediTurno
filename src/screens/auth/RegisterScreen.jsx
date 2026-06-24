import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import DateTimePicker from '@react-native-community/datetimepicker'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../../constants/colors'
import { register } from '../../services/auth.service'
import { validarDocumento, validarCelularEC, fechaMaximaNacimiento, esMayorDeEdad } from '../../utils/documentos'
import { useDialog } from '../../context/DialogContext'

const MAX_FECHA_NAC = fechaMaximaNacimiento(18)

const TIPOS_DOC = [
  { valor: 'cedula',    clave: 'doc_cedula',    teclado: 'number-pad',  maxLength: 10 },
  { valor: 'pasaporte', clave: 'doc_pasaporte', teclado: 'default',     maxLength: 20 },
  { valor: 'ruc',       clave: 'doc_ruc',       teclado: 'number-pad',  maxLength: 13 },
]

export default function RegisterScreen({ navigation }) {
  const { t } = useTranslation()
  const dialog = useDialog()
  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    email: '',
    celular: '',
    fecha_nacimiento: '',
    password: '',
    tipo_documento: 'cedula',
    numero_documento: '',
  })
  const [mostrarPassword, setMostrarPassword] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [mostrarPicker, setMostrarPicker] = useState(false)
  const [fechaDate, setFechaDate] = useState(new Date(2000, 0, 1))
  // (filtro de edad: el picker no deja elegir fechas que impliquen < 18 años)

  function actualizar(campo, valor) {
    setForm(prev => ({ ...prev, [campo]: valor }))
  }

  function onChangeFecha(event, selectedDate) {
    if (Platform.OS === 'android') {
      setMostrarPicker(false)
      if (event.type === 'dismissed') return
    }
    if (selectedDate) {
      setFechaDate(selectedDate)
      const d = String(selectedDate.getDate()).padStart(2, '0')
      const m = String(selectedDate.getMonth() + 1).padStart(2, '0')
      const y = selectedDate.getFullYear()
      actualizar('fecha_nacimiento', `${d}/${m}/${y}`)
    }
  }

  function validar() {
    const { nombre, apellido, email, celular, fecha_nacimiento, password, tipo_documento, numero_documento } = form
    if (!nombre.trim() || !apellido.trim()) {
      dialog.alert(t('campos_requeridos'), 'Por favor ingresa tu nombre y apellido.', 'error')
      return false
    }
    if (!email.trim() || !email.includes('@')) {
      dialog.alert('Correo inválido', 'Ingresa un correo electrónico válido.', 'error')
      return false
    }
    const docResult = validarDocumento(tipo_documento, numero_documento)
    if (!docResult.valido) {
      dialog.alert(t('doc_invalido'), t(docResult.claveError), 'error')
      return false
    }
    if (!validarCelularEC(celular)) {
      dialog.alert(t('celular_invalido'), t('celular_invalido_msg'), 'error')
      return false
    }
    if (!fecha_nacimiento || fecha_nacimiento.length < 10) {
      dialog.alert(t('fecha_invalida'), 'Ingresa tu fecha de nacimiento completa (DD/MM/AAAA).', 'error')
      return false
    }
    // Convertir DD/MM/AAAA → ISO para validar edad.
    const [dd, mm, aaaa] = fecha_nacimiento.split('/')
    const iso = `${aaaa}-${mm?.padStart(2, '0')}-${dd?.padStart(2, '0')}`
    if (!esMayorDeEdad(iso, 18)) {
      dialog.alert(t('edad_minima'), t('edad_minima_msg'), 'error')
      return false
    }
    if (!password || password.length < 6) {
      dialog.alert('Contraseña corta', 'La contraseña debe tener al menos 6 caracteres.', 'error')
      return false
    }
    return true
  }

  async function handleRegister() {
    if (!validar()) return
    setCargando(true)
    try {
      const partes = form.fecha_nacimiento.split('/')
      const fechaISO = `${partes[2]}-${partes[1].padStart(2,'0')}-${partes[0].padStart(2,'0')}`
      await register({
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        email: form.email.trim().toLowerCase(),
        celular: form.celular.trim(),
        fecha_nacimiento: fechaISO,
        password: form.password,
        tipo_documento: form.tipo_documento,
        numero_documento: form.numero_documento.trim(),
      })
      dialog.showDialog({
        titulo: 'Registro exitoso',
        mensaje: 'Revisa tu correo para confirmar tu cuenta.',
        tipo: 'exito',
        botones: [{ text: 'Ir al login', style: 'default', onPress: () => navigation.navigate('Login') }],
      })
    } catch (error) {
      dialog.alert('Error al registrarse', traducirError(error.message), 'error')
    } finally {
      setCargando(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>

          <Text style={styles.titulo}>Crear cuenta</Text>
          <Text style={styles.subtitulo}>Completa tus datos para registrarte</Text>

          <Text style={styles.label}>Nombre</Text>
          <TextInput
            style={styles.input}
            value={form.nombre}
            onChangeText={v => actualizar('nombre', v)}
            placeholder="Tu nombre"
            placeholderTextColor={colors.textoClaro}
            autoCapitalize="words"
            returnKeyType="next"
          />

          <Text style={styles.label}>Apellido</Text>
          <TextInput
            style={styles.input}
            value={form.apellido}
            onChangeText={v => actualizar('apellido', v)}
            placeholder="Tu apellido"
            placeholderTextColor={colors.textoClaro}
            autoCapitalize="words"
            returnKeyType="next"
          />

          <Text style={styles.label}>Correo electrónico</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="mail-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={form.email}
              onChangeText={v => actualizar('email', v)}
              placeholder="correo@ejemplo.com"
              placeholderTextColor={colors.textoClaro}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
            />
          </View>

          <Text style={styles.label}>{t('tipo_documento')}</Text>
          <View style={styles.docTipoFila}>
            {TIPOS_DOC.map(({ valor, clave }) => {
              const activo = form.tipo_documento === valor
              return (
                <TouchableOpacity
                  key={valor}
                  style={[styles.docTipoBtn, activo && styles.docTipoBtnActivo]}
                  onPress={() => {
                    actualizar('tipo_documento', valor)
                    actualizar('numero_documento', '')
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.docTipoTexto, activo && styles.docTipoTextoActivo]}>
                    {t(clave)}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>

          <Text style={styles.label}>{t('numero_documento')}</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="card-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={form.numero_documento}
              onChangeText={v => actualizar('numero_documento', v)}
              placeholder={form.tipo_documento === 'pasaporte' ? 'AB123456' : '0102030405'}
              placeholderTextColor={colors.textoClaro}
              keyboardType={TIPOS_DOC.find(d => d.valor === form.tipo_documento)?.teclado}
              maxLength={TIPOS_DOC.find(d => d.valor === form.tipo_documento)?.maxLength}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="next"
            />
          </View>

          <Text style={styles.label}>Celular</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="call-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={form.celular}
              onChangeText={v => actualizar('celular', v)}
              placeholder="0991234567"
              placeholderTextColor={colors.textoClaro}
              keyboardType="phone-pad"
              maxLength={10}
              returnKeyType="next"
            />
          </View>

          <Text style={styles.label}>Fecha de nacimiento</Text>
          <TouchableOpacity
            style={styles.inputSelector}
            onPress={() => setMostrarPicker(true)}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.textoClaro} />
            <Text style={[styles.selectorTexto, !form.fecha_nacimiento && styles.selectorPlaceholder]}>
              {form.fecha_nacimiento || 'DD/MM/AAAA'}
            </Text>
          </TouchableOpacity>
          {mostrarPicker && Platform.OS === 'android' && (
            <DateTimePicker
              value={fechaDate}
              mode="date"
              display="spinner"
              onChange={onChangeFecha}
              maximumDate={MAX_FECHA_NAC}
            />
          )}
          {mostrarPicker && Platform.OS === 'ios' && (
            <Modal transparent animationType="slide">
              <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                  <TouchableOpacity onPress={() => setMostrarPicker(false)} style={styles.modalListo}>
                    <Text style={styles.modalListoTexto}>Listo</Text>
                  </TouchableOpacity>
                  <DateTimePicker
                    value={fechaDate}
                    mode="date"
                    display="spinner"
                    onChange={onChangeFecha}
                    maximumDate={MAX_FECHA_NAC}
                    locale="es"
                  />
                </View>
              </View>
            </Modal>
          )}

          <Text style={styles.label}>Contraseña</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={form.password}
              onChangeText={v => actualizar('password', v)}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor={colors.textoClaro}
              secureTextEntry={!mostrarPassword}
              returnKeyType="done"
              onSubmitEditing={handleRegister}
            />
            <TouchableOpacity
              onPress={() => setMostrarPassword(v => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={colors.textoClaro}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.boton, cargando && styles.botonDeshabilitado]}
            onPress={handleRegister}
            disabled={cargando}
            activeOpacity={0.85}
          >
            {cargando
              ? <ActivityIndicator color={colors.fondo} />
              : <Text style={styles.botonTexto}>Registrarse</Text>
            }
          </TouchableOpacity>

          <View style={styles.filaPie}>
            <Text style={styles.pieTexto}>¿Ya tienes cuenta? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkPrimario}>Inicia sesión</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function traducirError(mensaje) {
  if (mensaje.includes('User already registered')) return 'Ya existe una cuenta con ese correo.'
  if (mensaje.includes('Password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (mensaje.includes('Unable to validate email')) return 'El formato del correo no es válido.'
  return mensaje
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.fondo,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },

  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  titulo: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.textoP,
    marginBottom: 4,
  },
  subtitulo: {
    fontSize: 14,
    color: colors.textoS,
    marginBottom: 24,
  },

  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textoP,
    marginBottom: 6,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.textoP,
    backgroundColor: colors.fondo,
    marginBottom: 16,
  },
  inputConIcono: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 10,
    paddingHorizontal: 14,
    backgroundColor: colors.fondo,
    marginBottom: 16,
    gap: 10,
  },
  inputInner: {
    flex: 1,
    fontSize: 15,
    color: colors.textoP,
  },

  docTipoFila: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  docTipoBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    borderWidth: 1, borderColor: colors.borde,
    alignItems: 'center', backgroundColor: colors.fondo,
  },
  docTipoBtnActivo: { backgroundColor: colors.primarioClaro, borderColor: colors.primario },
  docTipoTexto: { fontSize: 13, color: colors.textoS, fontWeight: '500' },
  docTipoTextoActivo: { color: colors.primario, fontWeight: '700' },

  inputSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 10,
    paddingHorizontal: 14,
    backgroundColor: colors.fondo,
    marginBottom: 16,
    gap: 10,
  },
  selectorTexto: { fontSize: 15, color: colors.textoP, flex: 1 },
  selectorPlaceholder: { color: colors.textoClaro },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalContent: {
    backgroundColor: colors.fondo,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 32,
  },
  modalListo: {
    alignItems: 'flex-end',
    padding: 16,
  },
  modalListoTexto: {
    fontSize: 16,
    color: colors.primario,
    fontWeight: '600',
  },

  boton: {
    height: 52,
    backgroundColor: colors.primario,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  botonDeshabilitado: {
    opacity: 0.65,
  },
  botonTexto: {
    color: colors.fondo,
    fontSize: 16,
    fontWeight: '600',
  },

  filaPie: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  pieTexto: {
    fontSize: 14,
    color: colors.textoS,
  },
  linkPrimario: {
    fontSize: 14,
    color: colors.primario,
    fontWeight: '600',
  },
})
