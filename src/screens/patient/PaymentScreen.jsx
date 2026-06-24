import React, { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format } from 'date-fns'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../../constants/colors'
import { crearCita } from '../../services/appointments.service'
import { useAuth } from '../../context/AuthContext'
import { useDialog } from '../../context/DialogContext'
import { getDateLocale } from '../../i18n'

export default function PaymentScreen({ route, navigation }) {
  const { medico, horario, fecha, form, nombreMedico } = route.params
  const { session } = useAuth()
  const { t } = useTranslation()
  const dialog = useDialog()

  const [metodo, setMetodo] = useState('credito')
  const [numTarjeta, setNumTarjeta] = useState('')
  const [vencimiento, setVencimiento] = useState('')
  const [cvv, setCvv] = useState('')
  const [titular, setTitular] = useState('')
  const [procesando, setProcesando] = useState(false)

  const precio = medico?.consultorio?.precio_consulta

  // Formato visual del número de tarjeta: grupos de 4.
  function onChangeNumTarjeta(v) {
    const limpio = v.replace(/\D/g, '').slice(0, 16)
    const grupos = limpio.match(/.{1,4}/g)
    setNumTarjeta(grupos ? grupos.join(' ') : '')
  }

  function onChangeVencimiento(v) {
    const limpio = v.replace(/\D/g, '').slice(0, 4)
    if (limpio.length >= 3) setVencimiento(`${limpio.slice(0, 2)}/${limpio.slice(2)}`)
    else setVencimiento(limpio)
  }

  async function pagarYConfirmar() {
    setProcesando(true)
    try {
      // Simulación visual de procesamiento de pago.
      await new Promise(r => setTimeout(r, 1400))

      await crearCita({
        pacienteId: session.user.id,
        medicoId: medico.id,
        horarioId: horario.id,
        motivo: form.motivo.trim(),
        paraOtraPersona: form.paraOtra,
        nombrePacienteReal: form.paraOtra ? form.nombreOtro.trim() : null,
        edadPaciente: form.paraOtra ? parseInt(form.edadOtro) || null : null,
        generoPaciente: form.paraOtra ? form.generoOtro || null : null,
      })

      dialog.showDialog({
        titulo: '¡Cita confirmada!',
        mensaje: `Tu cita con ${nombreMedico} está agendada para el ${format(fecha, "d 'de' MMMM", { locale: getDateLocale() })} a las ${horario.hora_inicio.slice(0, 5)}.`,
        tipo: 'exito',
        botones: [{
          text: t('mis_citas'),
          style: 'default',
          onPress: () => {
            // Ir a la pestaña de citas y limpiar el stack de agendamiento (Home),
            // para no volver a ver la pantalla de pago al regresar a Inicio.
            navigation.navigate('AppointmentsTab', { screen: 'Appointments', params: { tabInicial: 'Próximas' } })
            navigation.popToTop()
          },
        }],
      })
    } catch (e) {
      dialog.alert('Error', e.message, 'error')
    } finally {
      setProcesando(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} disabled={procesando}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>
          <View>
            <Text style={styles.titulo}>{t('pago_titulo')}</Text>
            <Text style={styles.subtitulo}>{t('pago_sub')}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Resumen del total */}
          <View style={styles.totalCard}>
            <View>
              <Text style={styles.totalLabel}>{t('total_pagar')}</Text>
              <Text style={styles.totalMedico} numberOfLines={1}>{nombreMedico}</Text>
            </View>
            <Text style={styles.totalMonto}>{precio != null ? `$${precio}` : '—'}</Text>
          </View>

          {/* Método */}
          <Text style={styles.seccionLabel}>{t('metodo_pago')}</Text>
          <View style={styles.metodoFila}>
            {[
              { v: 'credito', clave: 'tarjeta_credito', icono: 'card-outline' },
              { v: 'debito',  clave: 'tarjeta_debito',  icono: 'card' },
            ].map(({ v, clave, icono }) => {
              const activo = metodo === v
              return (
                <TouchableOpacity
                  key={v}
                  style={[styles.metodoBtn, activo && styles.metodoBtnActivo]}
                  onPress={() => setMetodo(v)}
                  activeOpacity={0.85}
                >
                  <Ionicons name={icono} size={20} color={activo ? colors.primario : colors.textoS} />
                  <Text style={[styles.metodoTexto, activo && styles.metodoTextoActivo]}>{t(clave)}</Text>
                </TouchableOpacity>
              )
            })}
          </View>

          {/* Tarjeta visual */}
          <View style={styles.tarjeta}>
            <View style={styles.tarjetaTop}>
              <Ionicons name="card" size={26} color={colors.fondo} />
              <Ionicons name="wifi" size={20} color={colors.fondo + 'CC'} />
            </View>
            <Text style={styles.tarjetaNum}>{numTarjeta || '•••• •••• •••• ••••'}</Text>
            <View style={styles.tarjetaBottom}>
              <Text style={styles.tarjetaTitular} numberOfLines={1}>
                {titular ? titular.toUpperCase() : t('titular_tarjeta').toUpperCase()}
              </Text>
              <Text style={styles.tarjetaVenc}>{vencimiento || 'MM/AA'}</Text>
            </View>
          </View>

          {/* Campos */}
          <Text style={styles.label}>{t('num_tarjeta')}</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="card-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={numTarjeta}
              onChangeText={onChangeNumTarjeta}
              placeholder="1234 5678 9012 3456"
              placeholderTextColor={colors.textoClaro}
              keyboardType="number-pad"
            />
          </View>

          <View style={styles.filaDoble}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{t('vencimiento')}</Text>
              <View style={styles.inputConIcono}>
                <TextInput
                  style={styles.inputInner}
                  value={vencimiento}
                  onChangeText={onChangeVencimiento}
                  placeholder="MM/AA"
                  placeholderTextColor={colors.textoClaro}
                  keyboardType="number-pad"
                />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>CVV</Text>
              <View style={styles.inputConIcono}>
                <TextInput
                  style={styles.inputInner}
                  value={cvv}
                  onChangeText={v => setCvv(v.replace(/\D/g, '').slice(0, 4))}
                  placeholder="•••"
                  placeholderTextColor={colors.textoClaro}
                  keyboardType="number-pad"
                  secureTextEntry
                />
              </View>
            </View>
          </View>

          <Text style={styles.label}>{t('titular_tarjeta')}</Text>
          <View style={styles.inputConIcono}>
            <Ionicons name="person-outline" size={18} color={colors.textoClaro} />
            <TextInput
              style={styles.inputInner}
              value={titular}
              onChangeText={setTitular}
              placeholder="Nombre del titular"
              placeholderTextColor={colors.textoClaro}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.simNota}>
            <Ionicons name="lock-closed" size={13} color={colors.textoClaro} />
            <Text style={styles.simNotaTexto}>{t('pago_sub')}</Text>
          </View>
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.btnPagar, procesando && styles.btnDeshabilitado]}
            onPress={pagarYConfirmar}
            disabled={procesando}
            activeOpacity={0.88}
          >
            {procesando ? (
              <>
                <ActivityIndicator color={colors.fondo} />
                <Text style={styles.btnPagarTexto}>{t('procesando_pago')}</Text>
              </>
            ) : (
              <>
                <Ionicons name="lock-closed" size={17} color={colors.fondo} />
                <Text style={styles.btnPagarTexto}>
                  {t('pagar_confirmar')}{precio != null ? ` · $${precio}` : ''}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  titulo: { fontSize: 18, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 12, color: colors.textoS, marginTop: 1 },

  scroll: { padding: 20, paddingBottom: 32 },

  totalCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: colors.primarioClaro, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.primario + '30', marginBottom: 22,
  },
  totalLabel: { fontSize: 12, color: colors.textoS, fontWeight: '600' },
  totalMedico: { fontSize: 14, color: colors.textoP, fontWeight: '700', marginTop: 2, maxWidth: 200 },
  totalMonto: { fontSize: 26, fontWeight: '800', color: colors.primario },

  seccionLabel: { fontSize: 14, fontWeight: '600', color: colors.textoP, marginBottom: 10 },
  metodoFila: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  metodoBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.borde,
    backgroundColor: colors.fondoGris,
  },
  metodoBtnActivo: { borderColor: colors.primario, backgroundColor: colors.primarioClaro },
  metodoTexto: { fontSize: 13, color: colors.textoS, fontWeight: '600' },
  metodoTextoActivo: { color: colors.primario },

  tarjeta: {
    backgroundColor: colors.primario, borderRadius: 16, padding: 20, gap: 18,
    marginBottom: 22,
    shadowColor: colors.primario, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  tarjetaTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tarjetaNum: { fontSize: 19, fontWeight: '700', color: colors.fondo, letterSpacing: 2 },
  tarjetaBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  tarjetaTitular: { fontSize: 12, fontWeight: '600', color: colors.fondo + 'DD', flex: 1, marginRight: 12 },
  tarjetaVenc: { fontSize: 13, fontWeight: '700', color: colors.fondo },

  label: { fontSize: 13, fontWeight: '500', color: colors.textoP, marginBottom: 6, marginTop: 12 },
  inputConIcono: {
    flexDirection: 'row', alignItems: 'center', height: 50,
    borderWidth: 1, borderColor: colors.borde, borderRadius: 10,
    paddingHorizontal: 14, backgroundColor: colors.fondo, gap: 10,
  },
  inputInner: { flex: 1, fontSize: 15, color: colors.textoP },
  filaDoble: { flexDirection: 'row', gap: 12 },

  simNota: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    marginTop: 20,
  },
  simNotaTexto: { fontSize: 11, color: colors.textoClaro, textAlign: 'center' },

  footer: { padding: 16, borderTopWidth: 1, borderTopColor: colors.borde },
  btnPagar: {
    height: 54, backgroundColor: colors.primario, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8,
  },
  btnDeshabilitado: { opacity: 0.7 },
  btnPagarTexto: { color: colors.fondo, fontSize: 15, fontWeight: '700' },
})
