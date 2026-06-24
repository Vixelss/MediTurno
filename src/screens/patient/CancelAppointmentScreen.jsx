import React, { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../../constants/colors'
import { cancelarCita } from '../../services/appointments.service'
import { useAuth } from '../../context/AuthContext'
import { useDialog } from '../../context/DialogContext'

// `valor` se guarda en la BD (canónico); `clave` es solo para mostrar traducido.
const MOTIVOS = [
  { valor: 'No puedo asistir ese día', clave: 'motivo_no_asistir' },
  { valor: 'Mejora de mi condición',   clave: 'motivo_mejora' },
  { valor: 'Cambio de médico',         clave: 'motivo_cambio_medico' },
  { valor: 'Problemas económicos',     clave: 'motivo_economico' },
  { valor: 'Emergencia personal',      clave: 'motivo_emergencia' },
  { valor: 'Otro motivo',              clave: 'motivo_otro' },
]

export default function CancelAppointmentScreen({ route, navigation }) {
  const { cita } = route.params
  const { session } = useAuth()
  const { t } = useTranslation()
  const dialog = useDialog()
  const [motivoSeleccionado, setMotivoSeleccionado] = useState(null)
  const [detalle, setDetalle] = useState('')
  const [cancelando, setCancelando] = useState(false)

  async function ejecutarCancelacion() {
    setCancelando(true)
    try {
      await cancelarCita(cita.id, {
        motivoTipo: motivoSeleccionado,
        motivoDetalle: detalle.trim() || null,
        realizadoPor: session.user.id,
      })
      dialog.showDialog({
        titulo: t('estado_cancelada'),
        mensaje: 'Tu cita ha sido cancelada exitosamente.',
        tipo: 'exito',
        botones: [{
          text: t('aceptar'),
          style: 'default',
          onPress: () => navigation.navigate('AppointmentsTab', { screen: 'Appointments', params: { tabInicial: 'Canceladas' } }),
        }],
      })
    } catch (e) {
      dialog.alert('Error', e.message, 'error')
    } finally {
      setCancelando(false)
    }
  }

  function handleCancelar() {
    if (!motivoSeleccionado) {
      dialog.alert('', t('selecciona_motivo'), 'advertencia')
      return
    }
    dialog.confirm({
      titulo: t('confirmar_cancelacion'),
      mensaje: '¿Estás seguro de que deseas cancelar esta cita?',
      tipo: 'pregunta',
      destructivo: true,
      textoConfirmar: t('si_cancelar'),
      textoCancelar: t('opcion_no'),
      onConfirm: ejecutarCancelacion,
    })
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.primario} />
        </TouchableOpacity>

        <Text style={styles.titulo}>{t('cancelar_cita')}</Text>
        <Text style={styles.sub}>{t('selecciona_motivo')}</Text>

        <View style={styles.motivos}>
          {MOTIVOS.map(({ valor, clave }) => {
            const activo = motivoSeleccionado === valor
            return (
              <TouchableOpacity
                key={valor}
                style={[styles.motivoBtn, activo && styles.motivoBtnActivo]}
                onPress={() => setMotivoSeleccionado(valor)}
              >
                <View style={[styles.radio, activo && styles.radioActivo]}>
                  {activo && <View style={styles.radioDot} />}
                </View>
                <Text style={[styles.motivoTexto, activo && styles.motivoTextoActivo]}>{t(clave)}</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {motivoSeleccionado === 'Otro motivo' && (
          <>
            <Text style={styles.label}>{t('detalle_opcional')}</Text>
            <TextInput
              style={[styles.input, styles.inputArea]}
              value={detalle}
              onChangeText={setDetalle}
              placeholder={t('describe_motivo')}
              placeholderTextColor={colors.textoClaro}
              multiline
              numberOfLines={3}
            />
          </>
        )}

        <TouchableOpacity
          style={[styles.btnCancelar, cancelando && styles.btnDeshabilitado]}
          onPress={handleCancelar}
          disabled={cancelando}
        >
          {cancelando ? (
            <ActivityIndicator color={colors.fondo} />
          ) : (
            <>
              <Ionicons name="close-circle-outline" size={18} color={colors.fondo} />
              <Text style={styles.btnCancelarTexto}>{t('confirmar_cancelacion')}</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginBottom: 4 },
  sub: { fontSize: 14, color: colors.textoS, marginBottom: 24 },

  motivos: { gap: 10 },
  motivoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 10, backgroundColor: colors.fondo,
  },
  motivoBtnActivo: { borderColor: colors.error, backgroundColor: '#FEF2F2' },
  radio: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: colors.borde,
    justifyContent: 'center', alignItems: 'center',
  },
  radioActivo: { borderColor: colors.error },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.error },
  motivoTexto: { fontSize: 14, color: colors.textoP },
  motivoTextoActivo: { color: colors.error, fontWeight: '500' },

  label: { fontSize: 14, fontWeight: '500', color: colors.textoP, marginTop: 20, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: colors.borde, borderRadius: 10,
    paddingHorizontal: 14, fontSize: 15, color: colors.textoP, backgroundColor: colors.fondo,
  },
  inputArea: { height: 88, paddingTop: 12, textAlignVertical: 'top' },

  btnCancelar: {
    marginTop: 32, height: 52, backgroundColor: colors.error,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 8,
  },
  btnDeshabilitado: { opacity: 0.6 },
  btnCancelarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
