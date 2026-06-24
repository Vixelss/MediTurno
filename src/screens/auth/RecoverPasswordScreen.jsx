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
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { recoverPassword } from '../../services/auth.service'
import { useDialog } from '../../context/DialogContext'

export default function RecoverPasswordScreen({ navigation }) {
  const dialog = useDialog()
  const [email, setEmail] = useState('')
  const [cargando, setCargando] = useState(false)
  const [enviado, setEnviado] = useState(false)

  async function handleRecuperar() {
    if (!email.trim() || !email.includes('@')) {
      dialog.alert('Correo inválido', 'Ingresa un correo electrónico válido.', 'error')
      return
    }
    setCargando(true)
    try {
      await recoverPassword(email.trim().toLowerCase())
      setEnviado(true)
    } catch (error) {
      dialog.alert('Error', traducirError(error.message), 'error')
    } finally {
      setCargando(false)
    }
  }

  if (enviado) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>

          <View style={styles.exitoArea}>
            <View style={styles.exitoIcono}>
              <Ionicons name="checkmark" size={36} color={colors.fondo} />
            </View>
            <Text style={styles.exitoTitulo}>Correo enviado</Text>
            <Text style={styles.exitoMensaje}>
              Hemos enviado un enlace de recuperación a{'\n'}
              <Text style={styles.emailDestacado}>{email}</Text>
              {'\n\n'}Revisa tu bandeja de entrada y sigue las instrucciones para restablecer tu contraseña.
            </Text>
            <TouchableOpacity
              style={styles.boton}
              onPress={() => navigation.navigate('Login')}
              activeOpacity={0.85}
            >
              <Text style={styles.botonTexto}>Volver al login</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>

          <Text style={styles.titulo}>Recuperar contraseña</Text>
          <Text style={styles.subtitulo}>
            Ingresa tu correo y te enviaremos un enlace para restablecer tu contraseña.
          </Text>

          <Text style={styles.label}>Correo electrónico</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="mail-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={email}
              onChangeText={setEmail}
              placeholder="correo@ejemplo.com"
              placeholderTextColor={colors.textoClaro}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleRecuperar}
            />
          </View>

          <TouchableOpacity
            style={[styles.boton, cargando && styles.botonDeshabilitado]}
            onPress={handleRecuperar}
            disabled={cargando}
            activeOpacity={0.85}
          >
            {cargando
              ? <ActivityIndicator color={colors.fondo} />
              : <Text style={styles.botonTexto}>Enviar enlace</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkVolver}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.linkTexto}>Volver al inicio de sesión</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function traducirError(mensaje) {
  if (mensaje.includes('User not found')) return 'No existe una cuenta con ese correo.'
  if (mensaje.includes('Too many requests')) return 'Demasiados intentos. Espera unos minutos.'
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
    marginBottom: 28,
  },

  titulo: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textoP,
    marginBottom: 8,
  },
  subtitulo: {
    fontSize: 14,
    color: colors.textoS,
    lineHeight: 20,
    marginBottom: 28,
  },

  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textoP,
    marginBottom: 6,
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
    marginBottom: 24,
    gap: 10,
  },
  inputInner: {
    flex: 1,
    fontSize: 15,
    color: colors.textoP,
  },

  boton: {
    height: 52,
    backgroundColor: colors.primario,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  botonDeshabilitado: {
    opacity: 0.65,
  },
  botonTexto: {
    color: colors.fondo,
    fontSize: 16,
    fontWeight: '600',
  },

  linkVolver: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  linkTexto: {
    fontSize: 14,
    color: colors.primario,
    fontWeight: '500',
  },

  exitoArea: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 40,
  },
  exitoIcono: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.exito,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  exitoTitulo: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textoP,
    marginBottom: 12,
  },
  exitoMensaje: {
    fontSize: 14,
    color: colors.textoS,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 36,
  },
  emailDestacado: {
    color: colors.textoP,
    fontWeight: '600',
  },
})
