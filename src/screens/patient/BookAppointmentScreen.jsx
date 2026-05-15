import React, { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, addDays, isSameDay, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { colors } from '../../constants/colors'
import { getHorariosDisponibles, crearCita } from '../../services/appointments.service'
import { useAuth } from '../../context/AuthContext'

function IndicadorPasos({ paso }) {
  return (
    <View style={styles.indicador}>
      {[1, 2, 3].map(n => (
        <React.Fragment key={n}>
          <View style={[styles.paso, paso >= n && styles.pasoActivo]}>
            <Text style={[styles.pasoNum, paso >= n && styles.pasoNumActivo]}>{n}</Text>
          </View>
          {n < 3 && <View style={[styles.lineaPaso, paso > n && styles.lineaPasoActiva]} />}
        </React.Fragment>
      ))}
    </View>
  )
}

// Paso 1 — Fecha + Horarios en un solo paso
function PasoFechaHorario({ medico, fechaSeleccionada, onSeleccionarFecha, horarioSeleccionado, onSeleccionarHorario }) {
  const dias = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i + 1))
  const [horarios, setHorarios] = useState([])
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    if (!fechaSeleccionada) { setHorarios([]); return }
    setCargando(true)
    getHorariosDisponibles(medico.id, format(fechaSeleccionada, 'yyyy-MM-dd'))
      .then(setHorarios)
      .catch(() => setHorarios([]))
      .finally(() => setCargando(false))
  }, [fechaSeleccionada, medico.id])

  return (
    <ScrollView style={styles.pasoContenido} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
      <Text style={styles.pasoTitulo}>Fecha y horario</Text>
      <Text style={styles.pasoSub}>Horario de atención: {medico.dias_atencion}</Text>

      {/* Calendario */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.diasScroll}>
        {dias.map(dia => {
          const activo = fechaSeleccionada && isSameDay(dia, fechaSeleccionada)
          return (
            <TouchableOpacity
              key={dia.toISOString()}
              style={[styles.diaBtn, activo && styles.diaBtnActivo]}
              onPress={() => { onSeleccionarFecha(dia); onSeleccionarHorario(null) }}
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

      {/* Horarios */}
      {fechaSeleccionada && (
        <View style={{ marginTop: 24 }}>
          <Text style={styles.seccionLabel}>
            Horarios disponibles — {format(fechaSeleccionada, "EEEE d 'de' MMMM", { locale: es })}
          </Text>
          {cargando ? (
            <ActivityIndicator color={colors.primario} style={{ marginTop: 20 }} />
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
                    onPress={() => onSeleccionarHorario(h)}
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

// Paso 2 — Datos del paciente
function PasoDatos({ form, onChange }) {
  return (
    <ScrollView style={styles.pasoContenido} contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Text style={styles.pasoTitulo}>Datos de la cita</Text>

      <Text style={styles.label}>Motivo de consulta</Text>
      <TextInput
        style={[styles.input, styles.inputArea]}
        value={form.motivo}
        onChangeText={v => onChange('motivo', v)}
        placeholder="Describe brevemente tu motivo..."
        placeholderTextColor={colors.textoClaro}
        multiline
        numberOfLines={3}
      />

      <Text style={styles.label}>¿Es para otra persona?</Text>
      <View style={styles.toggleFila}>
        {['No', 'Sí'].map((op, i) => {
          const val = i === 1
          const activo = form.paraOtra === val
          return (
            <TouchableOpacity
              key={op}
              style={[styles.toggleBtn, activo && styles.toggleBtnActivo]}
              onPress={() => onChange('paraOtra', val)}
            >
              <Text style={[styles.toggleTexto, activo && styles.toggleTextoActivo]}>{op}</Text>
            </TouchableOpacity>
          )
        })}
      </View>

      {form.paraOtra && (
        <>
          <Text style={styles.label}>Nombre del paciente</Text>
          <TextInput
            style={styles.input}
            value={form.nombreOtro}
            onChangeText={v => onChange('nombreOtro', v)}
            placeholder="Nombre completo"
            placeholderTextColor={colors.textoClaro}
          />
          <Text style={styles.label}>Edad</Text>
          <TextInput
            style={styles.input}
            value={form.edadOtro}
            onChangeText={v => onChange('edadOtro', v)}
            placeholder="Ej: 35"
            placeholderTextColor={colors.textoClaro}
            keyboardType="numeric"
          />
          <Text style={styles.label}>Género</Text>
          <View style={styles.toggleFila}>
            {['Masculino', 'Femenino'].map(g => {
              const activo = form.generoOtro === g.toLowerCase()
              return (
                <TouchableOpacity
                  key={g}
                  style={[styles.toggleBtn, activo && styles.toggleBtnActivo]}
                  onPress={() => onChange('generoOtro', g.toLowerCase())}
                >
                  <Text style={[styles.toggleTexto, activo && styles.toggleTextoActivo]}>{g}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </>
      )}
    </ScrollView>
  )
}

// Paso 3 — Resumen de la cita
function PasoResumen({ medico, fecha, horario, form, nombreMedico }) {
  return (
    <ScrollView style={styles.pasoContenido} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
      <Text style={styles.pasoTitulo}>Resumen de la cita</Text>
      <Text style={styles.pasoSub}>Revisa los datos antes de confirmar</Text>

      <View style={styles.resumenCard}>
        {/* Médico */}
        <View style={styles.resumenFila}>
          {medico.foto_url ? (
            <Image source={{ uri: medico.foto_url }} style={styles.resumenAvatar} />
          ) : (
            <View style={[styles.resumenAvatar, styles.resumenAvatarPH]}>
              <Text style={{ color: colors.primario, fontWeight: '700', fontSize: 18 }}>
                {(medico.perfil?.nombre ?? 'D')[0].toUpperCase()}
              </Text>
            </View>
          )}
          <View>
            <Text style={styles.resumenNombre}>{nombreMedico}</Text>
            <Text style={styles.resumenEsp}>{medico.especialidades?.nombre}</Text>
          </View>
        </View>

        <View style={styles.resumenDivisor} />

        {/* Detalles */}
        <FilaResumen label="Fecha" valor={format(fecha, "EEEE d 'de' MMMM yyyy", { locale: es })} />
        <FilaResumen label="Hora" valor={`${horario.hora_inicio.slice(0, 5)} – ${horario.hora_fin.slice(0, 5)}`} />
        <FilaResumen label="Motivo" valor={form.motivo} />
        {form.paraOtra && (
          <>
            <FilaResumen label="Para" valor={form.nombreOtro} />
            {form.edadOtro ? <FilaResumen label="Edad" valor={`${form.edadOtro} años`} /> : null}
            {form.generoOtro ? <FilaResumen label="Género" valor={form.generoOtro} /> : null}
          </>
        )}
      </View>
    </ScrollView>
  )
}

function FilaResumen({ label, valor }) {
  return (
    <View style={styles.filaResumen}>
      <Text style={styles.filaResumenLabel}>{label}</Text>
      <Text style={styles.filaResumenValor}>{valor}</Text>
    </View>
  )
}

export default function BookAppointmentScreen({ route, navigation }) {
  const { medico } = route.params
  const { session } = useAuth()
  const [paso, setPaso] = useState(1)
  const [fecha, setFecha] = useState(null)
  const [horario, setHorario] = useState(null)
  const [form, setForm] = useState({ motivo: '', paraOtra: false, nombreOtro: '', edadOtro: '', generoOtro: '' })
  const [guardando, setGuardando] = useState(false)

  const nombreMedico = `Dr${medico.genero === 'femenino' ? 'a' : ''}. ${medico.perfil?.nombre ?? ''} ${medico.perfil?.apellido ?? ''}`

  function cambiarForm(campo, valor) {
    setForm(prev => ({ ...prev, [campo]: valor }))
  }

  function siguiente() {
    if (paso === 1) {
      if (!fecha) { Alert.alert('Selecciona una fecha'); return }
      if (!horario) { Alert.alert('Selecciona un horario disponible'); return }
      setPaso(2)
    } else if (paso === 2) {
      if (!form.motivo.trim()) { Alert.alert('Ingresa el motivo de la consulta'); return }
      if (form.paraOtra && !form.nombreOtro.trim()) { Alert.alert('Ingresa el nombre del paciente'); return }
      setPaso(3)
    } else {
      confirmar()
    }
  }

  async function confirmar() {
    setGuardando(true)
    try {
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
      Alert.alert(
        '¡Cita confirmada!',
        `Tu cita con ${nombreMedico} está agendada para el ${format(fecha, "d 'de' MMMM", { locale: es })} a las ${horario.hora_inicio.slice(0, 5)}.`,
        [
          {
            text: 'Ver mis citas',
            onPress: () => {
              navigation.navigate('AppointmentsTab', { screen: 'Appointments', params: { tabInicial: 'Próximas' } })
              navigation.reset({ index: 0, routes: [{ name: 'SearchDoctors' }] })
            },
          },
        ]
      )
    } catch (e) {
      Alert.alert('Error', e.message)
    } finally {
      setGuardando(false)
    }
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
            {medico.foto_url ? (
              <Image source={{ uri: medico.foto_url }} style={styles.headerAvatar} />
            ) : (
              <View style={[styles.headerAvatar, styles.headerAvatarPlaceholder]}>
                <Text style={{ color: colors.primario, fontWeight: '700' }}>
                  {(medico.perfil?.nombre ?? 'D')[0].toUpperCase()}
                </Text>
              </View>
            )}
            <View>
              <Text style={styles.headerNombre}>{nombreMedico}</Text>
              <Text style={styles.headerEsp}>{medico.especialidades?.nombre}</Text>
            </View>
          </View>
          <IndicadorPasos paso={paso} />
        </View>

        {/* Contenido por paso */}
        {paso === 1 && (
          <PasoFechaHorario
            medico={medico}
            fechaSeleccionada={fecha}
            onSeleccionarFecha={setFecha}
            horarioSeleccionado={horario}
            onSeleccionarHorario={setHorario}
          />
        )}
        {paso === 2 && (
          <PasoDatos form={form} onChange={cambiarForm} />
        )}
        {paso === 3 && (
          <PasoResumen medico={medico} fecha={fecha} horario={horario} form={form} nombreMedico={nombreMedico} />
        )}

        {/* Botón footer */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.btnContinuar, guardando && styles.btnDeshabilitado]}
            onPress={siguiente}
            disabled={guardando}
          >
            {guardando
              ? <ActivityIndicator color={colors.fondo} />
              : <Text style={styles.btnContinuarTexto}>{paso === 3 ? 'Confirmar cita' : 'Continuar'}</Text>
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
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
    gap: 12,
  },
  volverTexto: { fontSize: 15, color: colors.primario, fontWeight: '500' },
  headerMedico: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20 },
  headerAvatarPlaceholder: { backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center' },
  headerNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  headerEsp: { fontSize: 13, color: colors.textoS },

  indicador: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  paso: {
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 2, borderColor: colors.borde,
    justifyContent: 'center', alignItems: 'center',
  },
  pasoActivo: { borderColor: colors.primario, backgroundColor: colors.primario },
  pasoNum: { fontSize: 13, fontWeight: '700', color: colors.textoClaro },
  pasoNumActivo: { color: colors.fondo },
  lineaPaso: { flex: 1, height: 2, backgroundColor: colors.borde, marginHorizontal: 4 },
  lineaPasoActiva: { backgroundColor: colors.primario },

  pasoContenido: { flex: 1, padding: 20 },
  pasoTitulo: { fontSize: 18, fontWeight: '700', color: colors.textoP, marginBottom: 4 },
  pasoSub: { fontSize: 13, color: colors.textoS, marginBottom: 20, textTransform: 'capitalize' },

  seccionLabel: { fontSize: 14, fontWeight: '600', color: colors.textoP, marginBottom: 12 },

  diasScroll: { flexGrow: 0 },
  diaBtn: {
    alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14,
    borderRadius: 12, borderWidth: 1, borderColor: colors.borde,
    marginRight: 8, backgroundColor: colors.fondo, minWidth: 64,
  },
  diaBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  diaNombre: { fontSize: 11, color: colors.textoS, fontWeight: '600' },
  diaNum: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginVertical: 2 },
  diaMes: { fontSize: 11, color: colors.textoClaro },
  diaTextoActivo: { color: colors.fondo },

  sinHorarios: { textAlign: 'center', color: colors.textoS, marginTop: 20, fontSize: 14 },
  horariosGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  horarioBtn: {
    paddingVertical: 12, paddingHorizontal: 18,
    borderRadius: 8, borderWidth: 1, borderColor: colors.borde,
    backgroundColor: colors.fondo,
  },
  horarioBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  horarioTexto: { fontSize: 15, fontWeight: '600', color: colors.textoP },
  horarioTextoActivo: { color: colors.fondo },

  label: { fontSize: 14, fontWeight: '500', color: colors.textoP, marginBottom: 6, marginTop: 16 },
  input: {
    height: 48, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 8, paddingHorizontal: 14, fontSize: 15,
    color: colors.textoP, backgroundColor: colors.fondo,
  },
  inputArea: { height: 88, paddingTop: 12, textAlignVertical: 'top' },
  toggleFila: { flexDirection: 'row', gap: 10 },
  toggleBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 8,
    borderWidth: 1, borderColor: colors.borde,
    alignItems: 'center', backgroundColor: colors.fondo,
  },
  toggleBtnActivo: { backgroundColor: colors.primarioClaro, borderColor: colors.primario },
  toggleTexto: { fontSize: 14, color: colors.textoS, fontWeight: '500' },
  toggleTextoActivo: { color: colors.primario, fontWeight: '700' },

  // Resumen
  resumenCard: {
    borderWidth: 1, borderColor: colors.borde,
    borderRadius: 8, overflow: 'hidden',
  },
  resumenFila: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, backgroundColor: colors.fondoGris,
  },
  resumenAvatar: { width: 48, height: 48, borderRadius: 24 },
  resumenAvatarPH: {
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  resumenNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  resumenEsp: { fontSize: 13, color: colors.textoS },
  resumenDivisor: { height: 1, backgroundColor: colors.borde },
  filaResumen: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  filaResumenLabel: { fontSize: 14, color: colors.textoS },
  filaResumenValor: { fontSize: 14, color: colors.textoP, fontWeight: '500', flex: 1, textAlign: 'right' },

  footer: { padding: 16, borderTopWidth: 1, borderTopColor: colors.borde },
  btnContinuar: {
    height: 52, backgroundColor: colors.primario,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  btnDeshabilitado: { opacity: 0.6 },
  btnContinuarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
