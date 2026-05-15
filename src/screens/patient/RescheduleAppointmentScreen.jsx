import React, { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, addDays, isSameDay } from 'date-fns'
import { es } from 'date-fns/locale'
import { colors } from '../../constants/colors'
import { getHorariosDisponibles, reagendarCita } from '../../services/appointments.service'
import { useAuth } from '../../context/AuthContext'

function SelectorFecha({ medico, fechaSeleccionada, onSeleccionar }) {
  const dias = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i + 1))
  return (
    <View style={styles.pasoContenido}>
      <Text style={styles.pasoTitulo}>Selecciona una nueva fecha</Text>
      <Text style={styles.pasoSub}>Horario: {medico.dias_atencion}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.diasScroll}>
        {dias.map(dia => {
          const activo = fechaSeleccionada && isSameDay(dia, fechaSeleccionada)
          return (
            <TouchableOpacity
              key={dia.toISOString()}
              style={[styles.diaBtn, activo && styles.diaBtnActivo]}
              onPress={() => onSeleccionar(dia)}
            >
              <Text style={[styles.diaNombre, activo && styles.diaTextoActivo]}>
                {format(dia, 'EEE', { locale: es }).toUpperCase()}
              </Text>
              <Text style={[styles.diaNum, activo && styles.diaTextoActivo]}>
                {format(dia, 'd')}
              </Text>
              <Text style={[styles.diaMes, activo && styles.diaTextoActivo]}>
                {format(dia, 'MMM', { locale: es })}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>
    </View>
  )
}

function SelectorHorario({ medicoId, fecha, horarioSeleccionado, onSeleccionar }) {
  const [horarios, setHorarios] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    setCargando(true)
    getHorariosDisponibles(medicoId, format(fecha, 'yyyy-MM-dd'))
      .then(setHorarios)
      .catch(() => setHorarios([]))
      .finally(() => setCargando(false))
  }, [medicoId, fecha])

  return (
    <View style={styles.pasoContenido}>
      <Text style={styles.pasoTitulo}>Selecciona un horario</Text>
      <Text style={styles.pasoSub}>{format(fecha, "EEEE d 'de' MMMM", { locale: es })}</Text>
      {cargando ? (
        <ActivityIndicator color={colors.primario} style={{ marginTop: 32 }} />
      ) : horarios.length === 0 ? (
        <Text style={styles.sinHorarios}>No hay horarios disponibles para este día.</Text>
      ) : (
        <View style={styles.horariosGrid}>
          {horarios.map(h => {
            const activo = horarioSeleccionado?.id === h.id
            return (
              <TouchableOpacity
                key={h.id}
                style={[styles.horarioBtn, activo && styles.horarioBtnActivo]}
                onPress={() => onSeleccionar(h)}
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
  )
}

export default function RescheduleAppointmentScreen({ route, navigation }) {
  const { cita } = route.params
  const { session } = useAuth()
  const medico = cita.medicos
  const perfil = medico?.perfil
  const nombre = `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`

  const [paso, setPaso] = useState(1)
  const [fecha, setFecha] = useState(null)
  const [horario, setHorario] = useState(null)
  const [guardando, setGuardando] = useState(false)

  async function confirmar() {
    if (paso === 1) {
      if (!fecha) { Alert.alert('Selecciona una fecha'); return }
      setPaso(2)
      return
    }
    if (!horario) { Alert.alert('Selecciona un horario'); return }

    Alert.alert(
      'Confirmar reagendamiento',
      `¿Reagendar la cita al ${format(fecha, "d 'de' MMMM", { locale: es })} a las ${horario.hora_inicio.slice(0, 5)}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            setGuardando(true)
            try {
              await reagendarCita(cita.id, {
                pacienteId: session.user.id,
                medicoId: medico.id,
                nuevoHorarioId: horario.id,
              })
              Alert.alert('Cita reagendada', 'Tu cita ha sido reprogramada exitosamente.', [
                {
                  text: 'OK',
                  onPress: () => navigation.navigate('AppointmentsTab', { screen: 'Appointments', params: { tabInicial: 'Próximas' } }),
                },
              ])
            } catch (e) {
              Alert.alert('Error', e.message)
            } finally {
              setGuardando(false)
            }
          },
        },
      ]
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => paso > 1 ? setPaso(p => p - 1) : navigation.goBack()}>
            <Text style={styles.volverTexto}>{'< Volver'}</Text>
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
          {/* Indicador de 2 pasos */}
          <View style={styles.indicador}>
            {[1, 2].map(n => (
              <React.Fragment key={n}>
                <View style={[styles.paso, paso >= n && styles.pasoActivo]}>
                  <Text style={[styles.pasoNum, paso >= n && styles.pasoNumActivo]}>{n}</Text>
                </View>
                {n < 2 && <View style={[styles.lineaPaso, paso > n && styles.lineaPasoActiva]} />}
              </React.Fragment>
            ))}
          </View>
        </View>

        {paso === 1 && (
          <SelectorFecha medico={medico} fechaSeleccionada={fecha} onSeleccionar={d => { setFecha(d); setHorario(null) }} />
        )}
        {paso === 2 && (
          <SelectorHorario medicoId={medico.id} fecha={fecha} horarioSeleccionado={horario} onSeleccionar={setHorario} />
        )}

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.btnContinuar, guardando && styles.btnDeshabilitado]}
            onPress={confirmar}
            disabled={guardando}
          >
            {guardando
              ? <ActivityIndicator color={colors.fondo} />
              : <Text style={styles.btnContinuarTexto}>{paso === 2 ? 'Confirmar reagendamiento' : 'Continuar'}</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },

  header: {
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: colors.borde, gap: 10,
  },
  volverTexto: { fontSize: 15, color: colors.primario, fontWeight: '500', marginBottom: 8 },
  headerMedico: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20 },
  headerAvatarPH: { backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center' },
  headerNombre: { fontSize: 14, fontWeight: '700', color: colors.textoP },
  headerEsp: { fontSize: 12, color: colors.textoS },

  indicador: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  paso: {
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 1.5, borderColor: colors.borde,
    justifyContent: 'center', alignItems: 'center',
  },
  pasoActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  pasoNum: { fontSize: 13, fontWeight: '700', color: colors.textoClaro },
  pasoNumActivo: { color: colors.fondo },
  lineaPaso: { flex: 1, height: 1.5, backgroundColor: colors.borde },
  lineaPasoActiva: { backgroundColor: colors.primario },

  pasoContenido: { flex: 1, paddingHorizontal: 16, paddingTop: 20 },
  pasoTitulo: { fontSize: 17, fontWeight: '700', color: colors.textoP, marginBottom: 4 },
  pasoSub: { fontSize: 13, color: colors.textoS, marginBottom: 16 },

  diasScroll: { flexGrow: 0 },
  diaBtn: {
    width: 64, alignItems: 'center', paddingVertical: 10,
    marginRight: 8, borderRadius: 8,
    borderWidth: 1, borderColor: colors.borde,
  },
  diaBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  diaNombre: { fontSize: 11, color: colors.textoS, fontWeight: '500' },
  diaNum: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginVertical: 2 },
  diaMes: { fontSize: 11, color: colors.textoS },
  diaTextoActivo: { color: colors.fondo },

  sinHorarios: { marginTop: 32, textAlign: 'center', color: colors.textoS, fontSize: 14 },
  horariosGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  horarioBtn: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 8, borderWidth: 1, borderColor: colors.borde,
  },
  horarioBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  horarioTexto: { fontSize: 15, fontWeight: '600', color: colors.textoP },
  horarioTextoActivo: { color: colors.fondo },

  footer: { paddingHorizontal: 16, paddingVertical: 16, borderTopWidth: 1, borderTopColor: colors.borde },
  btnContinuar: {
    height: 52, backgroundColor: colors.primario,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  btnDeshabilitado: { opacity: 0.6 },
  btnContinuarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
