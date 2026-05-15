import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'
import { supabase } from '../../services/supabase'
import { useAuth } from '../../context/AuthContext'

export default function ChangePasswordScreen({ navigation }) {
  const { session } = useAuth()
  const [passwordActual, setPasswordActual] = useState('')
  const [passwordNueva, setPasswordNueva] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [mostrarActual, setMostrarActual] = useState(false)
  const [mostrarNueva, setMostrarNueva] = useState(false)
  const [mostrarConfirm, setMostrarConfirm] = useState(false)
  const [guardando, setGuardando] = useState(false)

  async function handleGuardar() {
    if (!passwordActual) {
      Alert.alert('Campo requerido', 'Ingresa tu contraseña actual.')
      return
    }
    if (!passwordNueva || passwordNueva.length < 6) {
      Alert.alert('Contraseña inválida', 'La nueva contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (passwordNueva !== passwordConfirm) {
      Alert.alert('No coinciden', 'La nueva contraseña y la confirmación no coinciden.')
      return
    }
    if (passwordActual === passwordNueva) {
      Alert.alert('Sin cambios', 'La nueva contraseña debe ser diferente a la actual.')
      return
    }

    setGuardando(true)
    try {
      // Verificar contraseña actual re-autenticando
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: passwordActual,
      })
      if (signInError) {
        Alert.alert('Contraseña incorrecta', 'La contraseña actual no es correcta.')
        return
      }

      // Actualizar contraseña
      const { error } = await supabase.auth.updateUser({ password: passwordNueva })
      if (error) throw error

      Alert.alert('Contraseña actualizada', 'Tu contraseña ha sido cambiada exitosamente.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ])
    } catch (e) {
      Alert.alert('Error', e.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.volver}>
            <Text style={styles.volverTexto}>{'< Volver'}</Text>
          </TouchableOpacity>

          <Text style={styles.titulo}>Cambiar contraseña</Text>
          <Text style={styles.subtitulo}>Ingresa tu contraseña actual y la nueva contraseña.</Text>

          <Text style={styles.label}>Contraseña actual</Text>
          <View style={styles.inputConIcono}>
            <TextInput
              style={styles.inputInner}
              value={passwordActual}
              onChangeText={setPasswordActual}
              placeholder="Tu contraseña actual"
              placeholderTextColor={colors.textoClaro}
              secureTextEntry={!mostrarActual}
              returnKeyType="next"
            />
            <TouchableOpacity onPress={() => setMostrarActual(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.verText}>{mostrarActual ? 'Ocultar' : 'Ver'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Nueva contraseña</Text>
          <View style={styles.inputConIcono}>
            <TextInput
              style={styles.inputInner}
              value={passwordNueva}
              onChangeText={setPasswordNueva}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor={colors.textoClaro}
              secureTextEntry={!mostrarNueva}
              returnKeyType="next"
            />
            <TouchableOpacity onPress={() => setMostrarNueva(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.verText}>{mostrarNueva ? 'Ocultar' : 'Ver'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Confirmar nueva contraseña</Text>
          <View style={styles.inputConIcono}>
            <TextInput
              style={styles.inputInner}
              value={passwordConfirm}
              onChangeText={setPasswordConfirm}
              placeholder="Repite la nueva contraseña"
              placeholderTextColor={colors.textoClaro}
              secureTextEntry={!mostrarConfirm}
              returnKeyType="done"
              onSubmitEditing={handleGuardar}
            />
            <TouchableOpacity onPress={() => setMostrarConfirm(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.verText}>{mostrarConfirm ? 'Ocultar' : 'Ver'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.boton, guardando && styles.botonDeshabilitado]}
            onPress={handleGuardar}
            disabled={guardando}
            activeOpacity={0.85}
          >
            {guardando
              ? <ActivityIndicator color={colors.fondo} />
              : <Text style={styles.botonTexto}>Guardar contraseña</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 },

  volver: { marginBottom: 20 },
  volverTexto: { fontSize: 15, color: colors.primario, fontWeight: '500' },

  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginBottom: 4 },
  subtitulo: { fontSize: 14, color: colors.textoS, marginBottom: 28 },

  label: { fontSize: 14, fontWeight: '500', color: colors.textoP, marginBottom: 6, marginTop: 12 },
  inputConIcono: {
    flexDirection: 'row', alignItems: 'center',
    height: 48, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 8, paddingHorizontal: 14,
    backgroundColor: colors.fondo,
  },
  inputInner: { flex: 1, fontSize: 15, color: colors.textoP },
  verText: { fontSize: 13, color: colors.primario, fontWeight: '500', paddingLeft: 8 },

  boton: {
    marginTop: 32, height: 52, backgroundColor: colors.primario,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  botonDeshabilitado: { opacity: 0.65 },
  botonTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
