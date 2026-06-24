import React, { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, addDays, isSameDay } from 'date-fns'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../../constants/colors'
import { getHorariosDisponibles, reagendarCita } from '../../services/appointments.service'
import { useAuth } from '../../context/AuthContext'
import { useDialog } from '../../context/DialogContext'
import { getDateLocale } from '../../i18n'

// Selección de fecha + horario en una sola pantalla (mismo patrón que BookAppointment).
function SelectorFechaHorario({ medico, fecha, onFecha, horario, onHorario, t }) {
  const dias = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i + 1))
  const locale = getDateLocale()
  const [horarios, setHorarios] = useState([])
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    if (!fecha) { setHorarios([]); return }
    setCargando(true)
    getHorariosDisponibles(medico.id, format(fecha, 'yyyy-MM-dd'))
      .then(setHorarios)
      .catch(() => setHorarios([]))
      .finally(() => setCargando(false))
  }, [fecha, medico.id])

  return (
    <ScrollView style={styles.pasoContenido} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
      <Text style={styles.pasoTitulo}>{t('nueva_fecha')}</Text>
      {medico?.dias_atencion ? (
        <View style={styles.horarioAtencionWrap}>
          <Ionicons name="time-outline" size={14} color={colors.textoS} />
          <Text style={styles.pasoSub}>{t('horario_label')}: {medico.dias_atencion}</Text>
        </View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.diasScroll}>
        {dias.map(dia => {
          const activo = fecha && isSameDay(dia, fecha)
          return (
            <TouchableOpacity
              key={dia.toISOString()}
              style={[styles.diaBtn, activo && styles.diaBtnActivo]}
              onPress={() => { onFecha(dia); onHorario(null) }}
            >
              <Text style={[styles.diaNombre, activo && styles.diaTextoActivo]}>
                {format(dia, 'EEE', { locale }).toUpperCase()}
              </Text>
              <Text style={[styles.diaNum, activo && styles.diaTextoActivo]}>
                {format(dia, 'd')}
              </Text>
              <Text style={[styles.diaMes, activo && styles.diaTextoActivo]}>
                {format(dia, 'MMM', { locale })}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {fecha && (
        <View style={{ marginTop: 24 }}>
          <Text style={styles.seccionLabel}>
            {t('horarios_disponibles')} — {format(fecha, "EEEE d 'de' MMMM", { locale })}
          </Text>
          {cargando ? (
            <ActivityIndicator color={colors.primario} style={{ marginTop: 20 }} />
          ) : horarios.length === 0 ? (
            <View style={styles.sinHorariosWrap}>
              <Ionicons name="time-outline" size={28} color={colors.textoClaro} />
              <Text style={styles.sinHorarios}>{t('sin_horarios_dia')}</Text>
            </View>
          ) : (
            <View style={styles.horariosGrid}>
              {horarios.map(h => {
                const activo = horario?.id === h.id
                return (
                  <TouchableOpacity
                    key={h.id}
                    style={[styles.horarioBtn, activo && styles.horarioBtnActivo]}
                    onPress={() => onHorario(h)}
                  >
                    <Text style={[styles.horarioTexto, activo && styles.horarioTextoActivo]}>
                      {h.hora_inicio.slice(0, 5)}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  )
}

export default function RescheduleAppointmentScreen({ route, navigation }) {
  const { cita } = route.params
  const { session } = useAuth()
  const { t } = useTranslation()
  const dialog = useDialog()
  const medico = cita.medicos
  const perfil = medico?.perfil
  const nombre = `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`

  const [fecha, setFecha] = useState(null)
  const [horario, setHorario] = useState(null)
  const [guardando, setGuardando] = useState(false)

  async function ejecutarReagendamiento() {
    setGuardando(true)
    try {
      await reagendarCita(cita.id, {
        pacienteId: session.user.id,
        medicoId: medico.id,
        nuevoHorarioId: horario.id,
      })
      dialog.showDialog({
        titulo: t('estado_reprogramada'),
        mensaje: 'Tu cita ha sido reprogramada exitosamente.',
        tipo: 'exito',
        botones: [{
          text: t('aceptar'),
          style: 'default',
          onPress: () => navigation.navigate('AppointmentsTab', { screen: 'Appointments', params: { tabInicial: 'Próximas' } }),
        }],
      })
    } catch (e) {
      dialog.alert('Error', e.message, 'error')
    } finally {
      setGuardando(false)
    }
  }

  function confirmar() {
    if (!fecha) { dialog.alert('', t('nueva_fecha'), 'advertencia'); return }
    if (!horario) { dialog.alert('', t('selecciona_horario'), 'advertencia'); return }
    dialog.confirm({
      titulo: t('confirmar_reagendamiento'),
      mensaje: `${format(fecha, "d 'de' MMMM", { locale: getDateLocale() })} · ${horario.hora_inicio.slice(0, 5)}`,
      tipo: 'pregunta',
      textoConfirmar: t('aceptar'),
      textoCancelar: t('cancelar'),
      onConfirm: ejecutarReagendamiento,
    })
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>
          <View style={styles.headerMedico}>
            {medico?.foto_url ? (
              <Image source={{ uri: medico.foto_url }} style={styles.headerAvatar} />
            ) : (
              <View style={[styles.headerAvatar, styles.headerAvatarPH]}>
                <Text style={{ color: colors.primario, fontWeight: '700' }}>
                  {(perfil?.nombre ?? 'D')[0].toUpperCase()}
                </Text>
              </View>
            )}
            <View>
              <Text style={styles.headerNombre}>{nombre}</Text>
              <Text style={styles.headerEsp}>{medico?.especialidades?.nombre}</Text>
            </View>
          </View>
        </View>

        <SelectorFechaHorario
          medico={medico}
          fecha={fecha}
          onFecha={setFecha}
          horario={horario}
          onHorario={setHorario}
          t={t}
        />

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.btnContinuar, guardando && styles.btnDeshabilitado]}
            onPress={confirmar}
            disabled={guardando}
          >
            {guardando ? (
              <ActivityIndicator color={colors.fondo} />
            ) : (
              <>
                <Text style={styles.btnContinuarTexto}>{t('confirmar_reagendamiento')}</Text>
                <Ionicons name="checkmark-circle-outline" size={18} color={colors.fondo} />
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
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: colors.borde, gap: 12,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  headerMedico: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20 },
  headerAvatarPH: { backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center' },
  headerNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  headerEsp: { fontSize: 13, color: colors.textoS },

  pasoContenido: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  pasoTitulo: { fontSize: 18, fontWeight: '700', color: colors.textoP, marginBottom: 4 },
  horarioAtencionWrap: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 16 },
  pasoSub: { fontSize: 13, color: colors.textoS },
  seccionLabel: { fontSize: 14, fontWeight: '600', color: colors.textoP, marginBottom: 12 },

  diasScroll: { flexGrow: 0, marginTop: 4 },
  diaBtn: {
    alignItems: 'center', paddingVertical: 14, paddingHorizontal: 14,
    borderRadius: 12, borderWidth: 1, borderColor: colors.borde,
    marginRight: 8, minWidth: 68, backgroundColor: colors.fondo,
  },
  diaBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  diaNombre: { fontSize: 11, color: colors.textoS, fontWeight: '600' },
  diaNum: { fontSize: 22, fontWeight: '700', color: colors.textoP, marginVertical: 2 },
  diaMes: { fontSize: 11, color: colors.textoClaro },
  diaTextoActivo: { color: colors.fondo },

  sinHorariosWrap: { alignItems: 'center', marginTop: 24, gap: 8 },
  sinHorarios: { textAlign: 'center', color: colors.textoS, fontSize: 14 },
  horariosGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  horarioBtn: {
    paddingHorizontal: 20, paddingVertical: 12,
    borderRadius: 8, borderWidth: 1, borderColor: colors.borde,
    backgroundColor: colors.fondo,
  },
  horarioBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  horarioTexto: { fontSize: 15, fontWeight: '600', color: colors.textoP },
  horarioTextoActivo: { color: colors.fondo },

  footer: { paddingHorizontal: 16, paddingVertical: 16, borderTopWidth: 1, borderTopColor: colors.borde },
  btnContinuar: {
    height: 52, backgroundColor: colors.primario,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 8,
  },
  btnDeshabilitado: { opacity: 0.6 },
  btnContinuarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
