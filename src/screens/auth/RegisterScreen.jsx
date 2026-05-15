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
import { colors } from '../../constants/colors'
import { register } from '../../services/auth.service'

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    email: '',
    celular: '',
    fecha_nacimiento: '',
    password: '',
  })
  const [mostrarPassword, setMostrarPassword] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [mostrarPicker, setMostrarPicker] = useState(false)
  const [fechaDate, setFechaDate] = useState(new Date(2000, 0, 1))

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
    const { nombre, apellido, email, celular, fecha_nacimiento, password } = form
    if (!nombre.trim() || !apellido.trim()) {
      Alert.alert('Campos requeridos', 'Por favor ingresa tu nombre y apellido.')
      return false
    }
    if (!email.trim() || !email.includes('@')) {
      Alert.alert('Correo inválido', 'Ingresa un correo electrónico válido.')
      return false
    }
    if (!celular.trim() || celular.replace(/\D/g, '').length < 9) {
      Alert.alert('Celular inválido', 'Ingresa un número de celular válido (mínimo 9 dígitos).')
      return false
    }
    if (!fecha_nacimiento || fecha_nacimiento.length < 10) {
      Alert.alert('Fecha inválida', 'Ingresa tu fecha de nacimiento completa (DD/MM/AAAA).')
      return false
    }
    if (!password || password.length < 6) {
      Alert.alert('Contraseña corta', 'La contraseña debe tener al menos 6 caracteres.')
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
      })
      Alert.alert(
        'Registro exitoso',
        'Revisa tu correo para confirmar tu cuenta.',
        [{ text: 'Ir al login', onPress: () => navigation.navigate('Login') }]
      )
    } catch (error) {
      Alert.alert('Error al registrarse', traducirError(error.message))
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
          {/* Header con botón volver */}
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.volver}>
            <Text style={styles.volverTexto}>{'< Volver'}</Text>
          </TouchableOpacity>

          {/* Heading — "Crear cuenta" en 18px bold negro */}
          <Text style={styles.titulo}>Crear cuenta</Text>
          <Text style={styles.subtitulo}>Completa tus datos para registrarte</Text>

          {/* Nombre */}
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

          {/* Apellido */}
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

          {/* Correo */}
          <Text style={styles.label}>Correo electrónico</Text>
          <TextInput
            style={styles.input}
            value={form.email}
            onChangeText={v => actualizar('email', v)}
            placeholder="correo@ejemplo.com"
            placeholderTextColor={colors.textoClaro}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
          />

          {/* Celular */}
          <Text style={styles.label}>Celular</Text>
          <TextInput
            style={styles.input}
            value={form.celular}
            onChangeText={v => actualizar('celular', v)}
            placeholder="0991234567"
            placeholderTextColor={colors.textoClaro}
            keyboardType="phone-pad"
            returnKeyType="next"
          />

          {/* Fecha de nacimiento */}
          <Text style={styles.label}>Fecha de nacimiento</Text>
          <TouchableOpacity
            style={styles.inputSelector}
            onPress={() => setMostrarPicker(true)}
          >
            <Text style={form.fecha_nacimiento ? styles.selectorTexto : styles.selectorPlaceholder}>
              {form.fecha_nacimiento || 'DD/MM/AAAA'}
            </Text>
          </TouchableOpacity>
          {mostrarPicker && Platform.OS === 'android' && (
            <DateTimePicker
              value={fechaDate}
              mode="date"
              display="spinner"
              onChange={onChangeFecha}
              maximumDate={new Date()}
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
                    maximumDate={new Date()}
                    locale="es"
                  />
                </View>
              </View>
            </Modal>
          )}

          {/* Contraseña */}
          <Text style={styles.label}>Contraseña</Text>
          <View style={styles.inputConIcono}>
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
              <Text style={styles.verText}>{mostrarPassword ? 'Ocultar' : 'Ver'}</Text>
            </TouchableOpacity>
          </View>

          {/* Botón — full-width, esquinas rectas (no pill) */}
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

  volver: {
    marginBottom: 20,
  },
  volverTexto: {
    fontSize: 15,
    color: colors.primario,
    fontWeight: '500',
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

  // Campos con borde visible
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textoP,
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.textoP,
    backgroundColor: colors.fondo,
    marginBottom: 16,
  },
  inputConIcono: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 8,
    paddingHorizontal: 14,
    backgroundColor: colors.fondo,
    marginBottom: 28,
  },
  inputInner: {
    flex: 1,
    fontSize: 15,
    color: colors.textoP,
  },
  verText: {
    fontSize: 13,
    color: colors.primario,
    fontWeight: '500',
    paddingLeft: 8,
  },

  // Selector de fecha
  inputSelector: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
    backgroundColor: colors.fondo,
    marginBottom: 16,
  },
  selectorTexto: { fontSize: 15, color: colors.textoP },
  selectorPlaceholder: { fontSize: 15, color: colors.textoClaro },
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

  // Botón full-width, esquinas rectas (borderRadius: 8, no pill)
  boton: {
    height: 52,
    backgroundColor: colors.primario,
    borderRadius: 8,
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
