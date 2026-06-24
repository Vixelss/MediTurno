import React, { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Image, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { useDialog } from '../../context/DialogContext'
import { getPacienteCompleto, marcarCitaCompletada } from '../../services/doctor.service'

const DOC_LABEL = { cedula: 'Cédula', pasaporte: 'Pasaporte', ruc: 'RUC' }

function fechaCorta(isoDate) {
  if (!isoDate) return '—'
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

function FilaInfo({ label, valor, icono }) {
  return (
    <View style={styles.fila}>
      <View style={styles.filaLabelWrap}>
        {icono && <Ionicons name={icono} size={14} color={colors.textoS} />}
        <Text style={styles.filaLabel}>{label}</Text>
      </View>
      <Text style={styles.filaValor} numberOfLines={2}>{valor ?? '—'}</Text>
    </View>
  )
}

export default function DoctorCitaDetailScreen({ route, navigation }) {
  const { cita, modo = 'detalle' } = route.params
  const { session } = useAuth()
  const dialog = useDialog()
  const [paciente, setPaciente] = useState(cita.perfiles ?? null)
  const [cargando, setCargando] = useState(true)
  const [completando, setCompletando] = useState(false)

  useEffect(() => {
    if (!cita?.paciente_id) { setCargando(false); return }
    getPacienteCompleto(cita.paciente_id)
      .then(p => { if (p) setPaciente(p) })
      .catch(() => {})
      .finally(() => setCargando(false))
  }, [cita?.paciente_id])

  const horario = cita.horarios_disponibles
  const fecha = horario?.fecha ? format(parseISO(horario.fecha), "EEEE d 'de' MMMM yyyy", { locale: es }) : '—'
  const hora = horario?.hora_inicio?.slice(0, 5) ?? '—'
  const horaFin = horario?.hora_fin?.slice(0, 5) ?? '—'
  const nombreP = paciente ? `${paciente.nombre ?? ''} ${paciente.apellido ?? ''}`.trim() : 'Paciente'
  const docLabel = DOC_LABEL[paciente?.tipo_documento] ?? 'Documento'

  const estadoColor = {
    confirmada: colors.exito,
    completada: colors.textoClaro,
    cancelada: colors.error,
    reprogramada: colors.advertencia,
  }[cita.estado] ?? colors.textoClaro
  const estadoLabel = cita.estado.charAt(0).toUpperCase() + cita.estado.slice(1)

  async function completar() {
    setCompletando(true)
    try {
      await marcarCitaCompletada(cita.id, session.user.id)
      dialog.showDialog({
        titulo: 'Cita completada',
        mensaje: 'La cita ha sido marcada como completada.',
        tipo: 'exito',
        botones: [{ text: 'OK', style: 'default', onPress: () => navigation.goBack() }],
      })
    } catch (e) {
      dialog.alert('Error', e.message, 'error')
    } finally {
      setCompletando(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topActions}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>
        </View>

        <Text style={styles.titulo}>{modo === 'qr' ? 'QR verificado' : 'Detalle de cita'}</Text>
        {modo === 'qr' && (
          <View style={styles.qrOkBanner}>
            <Ionicons name="checkmark-circle" size={18} color={colors.exito} />
            <Text style={styles.qrOkTexto}>Código válido — verifica los datos del paciente</Text>
          </View>
        )}

        {/* Paciente */}
        <View style={styles.pacienteCard}>
          {paciente?.foto_url ? (
            <Image source={{ uri: paciente.foto_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPH]}>
              <Text style={styles.avatarLetra}>{(paciente?.nombre ?? 'P')[0].toUpperCase()}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.pacienteNombre}>{nombreP}</Text>
            <Text style={styles.pacienteSub}>Paciente</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: estadoColor + '20' }]}>
            <Text style={[styles.badgeTexto, { color: estadoColor }]}>{estadoLabel}</Text>
          </View>
        </View>

        {/* Información del paciente */}
        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Información del paciente</Text>
          {cargando ? (
            <ActivityIndicator color={colors.primario} style={{ marginVertical: 16 }} />
          ) : (
            <View style={styles.infoBox}>
              <FilaInfo label={docLabel} valor={paciente?.numero_documento} icono="card-outline" />
              <FilaInfo label="Fecha de nacimiento" valor={fechaCorta(paciente?.fecha_nacimiento)} icono="calendar-outline" />
              <FilaInfo label="Celular" valor={paciente?.celular} icono="call-outline" />
              {cita.para_otra_persona && (
                <>
                  <FilaInfo label="Atendido para" valor={cita.nombre_paciente_real} icono="person-outline" />
                  {cita.edad_paciente ? <FilaInfo label="Edad" valor={`${cita.edad_paciente} años`} icono="person-outline" /> : null}
                  {cita.genero_paciente ? <FilaInfo label="Género" valor={cita.genero_paciente} icono="person-outline" /> : null}
                </>
              )}
            </View>
          )}
        </View>

        {/* Detalles de la cita */}
        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Detalles de la cita</Text>
          <View style={styles.infoBox}>
            <FilaInfo label="Fecha" valor={fecha} icono="calendar-outline" />
            <FilaInfo label="Horario" valor={`${hora} – ${horaFin}`} icono="time-outline" />
            <FilaInfo label="Motivo" valor={cita.motivo} icono="document-text-outline" />
            <FilaInfo label="Estado" valor={estadoLabel} icono="ellipse-outline" />
          </View>
        </View>

        {/* Acciones del QR */}
        {modo === 'qr' && cita.estado === 'confirmada' && (
          <>
            <TouchableOpacity
              style={[styles.btnPrimario, completando && { opacity: 0.6 }]}
              onPress={completar}
              disabled={completando}
            >
              {completando
                ? <ActivityIndicator color={colors.fondo} />
                : <>
                    <Ionicons name="checkmark-done" size={18} color={colors.fondo} />
                    <Text style={styles.btnPrimarioTexto}>Marcar como completada</Text>
                  </>
              }
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnSecundario} onPress={() => navigation.goBack()} disabled={completando}>
              <Ionicons name="scan-outline" size={18} color={colors.primario} />
              <Text style={styles.btnSecundarioTexto}>Escanear otro</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  topActions: { marginTop: 12 },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginTop: 12, marginBottom: 12 },

  qrOkBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.exito + '12', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12, marginBottom: 16,
    borderWidth: 1, borderColor: colors.exito + '30',
  },
  qrOkTexto: { fontSize: 13, color: colors.exito, fontWeight: '600', flex: 1 },

  pacienteCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 12, backgroundColor: colors.fondoGris,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: colors.borde },
  avatarPH: { backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center', borderColor: colors.primarioClaro },
  avatarLetra: { fontSize: 22, fontWeight: '700', color: colors.primario },
  pacienteNombre: { fontSize: 16, fontWeight: '700', color: colors.textoP },
  pacienteSub: { fontSize: 13, color: colors.textoS, marginTop: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  badgeTexto: { fontSize: 12, fontWeight: '600' },

  seccion: { marginTop: 24 },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP, marginBottom: 10 },
  infoBox: { borderWidth: 1, borderColor: colors.borde, borderRadius: 12, overflow: 'hidden' },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 14, paddingVertical: 13, gap: 12,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  filaLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
  filaLabel: { fontSize: 14, color: colors.textoS },
  filaValor: { fontSize: 14, color: colors.textoP, fontWeight: '500', flex: 1, textAlign: 'right' },

  btnPrimario: {
    marginTop: 24, height: 52, borderRadius: 12, backgroundColor: colors.exito,
    justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8,
  },
  btnPrimarioTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
  btnSecundario: {
    marginTop: 12, height: 52, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.primario, backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8,
  },
  btnSecundarioTexto: { color: colors.primario, fontSize: 15, fontWeight: '600' },
})
