import React, { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'
import { cancelarCita } from '../../services/appointments.service'
import { useAuth } from '../../context/AuthContext'

const MOTIVOS = [
  'No puedo asistir ese día',
  'Mejora de mi condición',
  'Cambio de médico',
  'Problemas económicos',
  'Emergencia personal',
  'Otro motivo',
]

export default function CancelAppointmentScreen({ route, navigation }) {
  const { cita } = route.params
  const { session } = useAuth()
  const [motivoSeleccionado, setMotivoSeleccionado] = useState(null)
  const [detalle, setDetalle] = useState('')
  const [cancelando, setCancelando] = useState(false)

  async function handleCancelar() {
    if (!motivoSeleccionado) {
      Alert.alert('Selecciona un motivo')
      return
    }

    Alert.alert(
      'Confirmar cancelación',
      '¿Estás seguro de que deseas cancelar esta cita?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            setCancelando(true)
            try {
              await cancelarCita(cita.id, {
                motivoTipo: motivoSeleccionado,
                motivoDetalle: detalle.trim() || null,
                realizadoPor: session.user.id,
              })
              Alert.alert('Cita cancelada', 'Tu cita ha sido cancelada exitosamente.', [
                {
                  text: 'OK',
                  onPress: () => navigation.navigate('AppointmentsTab', { screen: 'Appointments', params: { tabInicial: 'Canceladas' } }),
                },
              ])
            } catch (e) {
              Alert.alert('Error', e.message)
            } finally {
              setCancelando(false)
            }
          },
        },
      ]
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.volver}>
          <Text style={styles.volverTexto}>{'< Volver'}</Text>
        </TouchableOpacity>

        <Text style={styles.titulo}>Cancelar cita</Text>
        <Text style={styles.sub}>Selecciona el motivo de la cancelación</Text>

        <View style={styles.motivos}>
          {MOTIVOS.map(m => {
            const activo = motivoSeleccionado === m
            return (
              <TouchableOpacity
                key={m}
                style={[styles.motivoBtn, activo && styles.motivoBtnActivo]}
                onPress={() => setMotivoSeleccionado(m)}
              >
                <View style={[styles.radio, activo && styles.radioActivo]}>
                  {activo && <View style={styles.radioDot} />}
                </View>
                <Text style={[styles.motivoTexto, activo && styles.motivoTextoActivo]}>{m}</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {motivoSeleccionado === 'Otro motivo' && (
          <>
            <Text style={styles.label}>Detalle (opcional)</Text>
            <TextInput
              style={[styles.input, styles.inputArea]}
              value={detalle}
              onChangeText={setDetalle}
              placeholder="Describe el motivo..."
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
          {cancelando
            ? <ActivityIndicator color={colors.fondo} />
            : <Text style={styles.btnCancelarTexto}>Confirmar cancelación</Text>
          }
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  volver: { paddingTop: 12, paddingBottom: 8 },
  volverTexto: { fontSize: 15, color: colors.primario, fontWeight: '500' },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginBottom: 4 },
  sub: { fontSize: 14, color: colors.textoS, marginBottom: 24 },

  motivos: { gap: 10 },
  motivoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 8, backgroundColor: colors.fondo,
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
    borderWidth: 1, borderColor: colors.borde, borderRadius: 8,
    paddingHorizontal: 14, fontSize: 15, color: colors.textoP, backgroundColor: colors.fondo,
  },
  inputArea: { height: 88, paddingTop: 12, textAlignVertical: 'top' },

  btnCancelar: {
    marginTop: 32, height: 52, backgroundColor: colors.error,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  btnDeshabilitado: { opacity: 0.6 },
  btnCancelarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
