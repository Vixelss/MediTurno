import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../../constants/colors'
import { supabase } from '../../services/supabase'
import { useAuth } from '../../context/AuthContext'
import { useDialog } from '../../context/DialogContext'

export default function ChangePasswordScreen({ navigation }) {
  const { session } = useAuth()
  const { t } = useTranslation()
  const dialog = useDialog()
  const [passwordActual, setPasswordActual] = useState('')
  const [passwordNueva, setPasswordNueva] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [mostrarActual, setMostrarActual] = useState(false)
  const [mostrarNueva, setMostrarNueva] = useState(false)
  const [mostrarConfirm, setMostrarConfirm] = useState(false)
  const [guardando, setGuardando] = useState(false)

  async function handleGuardar() {
    if (!passwordActual) {
      dialog.alert('Campo requerido', 'Ingresa tu contraseña actual.', 'advertencia')
      return
    }
    if (!passwordNueva || passwordNueva.length < 6) {
      dialog.alert('Contraseña inválida', 'La nueva contraseña debe tener al menos 6 caracteres.', 'error')
      return
    }
    if (passwordNueva !== passwordConfirm) {
      dialog.alert('No coinciden', 'La nueva contraseña y la confirmación no coinciden.', 'error')
      return
    }
    if (passwordActual === passwordNueva) {
      dialog.alert('Sin cambios', 'La nueva contraseña debe ser diferente a la actual.', 'advertencia')
      return
    }

    setGuardando(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: passwordActual,
      })
      if (signInError) {
        dialog.alert('Contraseña incorrecta', 'La contraseña actual no es correcta.', 'error')
        return
      }

      const { error } = await supabase.auth.updateUser({ password: passwordNueva })
      if (error) throw error

      dialog.showDialog({
        titulo: 'Contraseña actualizada',
        mensaje: 'Tu contraseña ha sido cambiada exitosamente.',
        tipo: 'exito',
        botones: [{ text: t('aceptar'), style: 'default', onPress: () => navigation.goBack() }],
      })
    } catch (e) {
      dialog.alert('Error', e.message, 'error')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>

          <Text style={styles.titulo}>{t('cambiar_contrasena')}</Text>
          <Text style={styles.subtitulo}>{t('cambiar_pass_sub')}</Text>

          <Text style={styles.label}>{t('pass_actual')}</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={passwordActual}
              onChangeText={setPasswordActual}
              placeholder={t('pass_actual_ph')}
              placeholderTextColor={colors.textoClaro}
              secureTextEntry={!mostrarActual}
              returnKeyType="next"
            />
            <TouchableOpacity onPress={() => setMostrarActual(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={mostrarActual ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textoClaro} />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>{t('pass_nueva')}</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="lock-open-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={passwordNueva}
              onChangeText={setPasswordNueva}
              placeholder={t('pass_min_ph')}
              placeholderTextColor={colors.textoClaro}
              secureTextEntry={!mostrarNueva}
              returnKeyType="next"
            />
            <TouchableOpacity onPress={() => setMostrarNueva(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={mostrarNueva ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textoClaro} />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>{t('pass_confirmar')}</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="lock-open-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={passwordConfirm}
              onChangeText={setPasswordConfirm}
              placeholder={t('pass_repite_ph')}
              placeholderTextColor={colors.textoClaro}
              secureTextEntry={!mostrarConfirm}
              returnKeyType="done"
              onSubmitEditing={handleGuardar}
            />
            <TouchableOpacity onPress={() => setMostrarConfirm(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={mostrarConfirm ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textoClaro} />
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
              : <Text style={styles.botonTexto}>{t('guardar_contrasena')}</Text>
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

  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginBottom: 4 },
  subtitulo: { fontSize: 14, color: colors.textoS, marginBottom: 28 },

  label: { fontSize: 14, fontWeight: '500', color: colors.textoP, marginBottom: 6, marginTop: 12 },
  inputConIcono: {
    flexDirection: 'row', alignItems: 'center',
    height: 50, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 10, paddingHorizontal: 14,
    backgroundColor: colors.fondo, gap: 10,
  },
  inputInner: { flex: 1, fontSize: 15, color: colors.textoP },

  boton: {
    marginTop: 32, height: 52, backgroundColor: colors.primario,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  botonDeshabilitado: { opacity: 0.65 },
  botonTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
