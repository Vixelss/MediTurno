import React, { useState } from 'react'
import {
  View,
  Text,
  Image,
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
import { colors } from '../../constants/colors'
import { login } from '../../services/auth.service'

const logo = require('../../../assets/logo.png')

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mostrarPassword, setMostrarPassword] = useState(false)
  const [cargando, setCargando] = useState(false)

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert('Campos requeridos', 'Por favor completa todos los campos.')
      return
    }
    setCargando(true)
    try {
      await login(email.trim().toLowerCase(), password)
      // La navegación la maneja AuthContext automáticamente al detectar la sesión
    } catch (error) {
      Alert.alert('Error al iniciar sesión', traducirError(error.message))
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
          {/* Logo */}
          <View style={styles.logoArea}>
            <Image source={logo} style={styles.logo} resizeMode="contain" />
          </View>

          <Text style={styles.titulo}>Bienvenido</Text>
          <Text style={styles.subtitulo}>Inicia sesión para continuar</Text>

          {/* Email */}
          <Text style={styles.label}>Correo electrónico</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="correo@ejemplo.com"
            placeholderTextColor={colors.textoClaro}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
          />

          {/* Contraseña */}
          <Text style={styles.label}>Contraseña</Text>
          <View style={styles.inputConIcono}>
            <TextInput
              style={styles.inputInner}
              value={password}
              onChangeText={setPassword}
              placeholder="Tu contraseña"
              placeholderTextColor={colors.textoClaro}
              secureTextEntry={!mostrarPassword}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <TouchableOpacity
              onPress={() => setMostrarPassword(v => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.verText}>{mostrarPassword ? 'Ocultar' : 'Ver'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('RecoverPassword')}
            style={styles.linkOlvide}
          >
            <Text style={styles.linkTexto}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>

          {/* Botón principal */}
          <TouchableOpacity
            style={[styles.boton, cargando && styles.botonDeshabilitado]}
            onPress={handleLogin}
            disabled={cargando}
            activeOpacity={0.85}
          >
            {cargando
              ? <ActivityIndicator color={colors.fondo} />
              : <Text style={styles.botonTexto}>Iniciar sesión</Text>
            }
          </TouchableOpacity>

          {/* Link a registro */}
          <View style={styles.filaPie}>
            <Text style={styles.pieTexto}>¿No tienes cuenta? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.linkPrimario}>Regístrate</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function traducirError(mensaje) {
  if (mensaje.includes('Invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (mensaje.includes('Email not confirmed')) return 'Debes confirmar tu correo antes de iniciar sesión.'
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
    paddingTop: 32,
    paddingBottom: 40,
  },

  logoArea: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logo: {
    width: 140,
    height: 140,
  },

  titulo: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.textoP,
    marginBottom: 4,
  },
  subtitulo: {
    fontSize: 14,
    color: colors.textoS,
    marginBottom: 28,
  },

  // Campos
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
    marginBottom: 12,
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

  // Link olvidé contraseña
  linkOlvide: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  linkTexto: {
    fontSize: 13,
    color: colors.primario,
    fontWeight: '500',
  },

  // Botón — full-width, padding generoso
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

  // Pie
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
