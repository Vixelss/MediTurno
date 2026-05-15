import React, { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Image, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { colors } from '../../constants/colors'
import { getCitaById } from '../../services/appointments.service'

function FilaInfo({ label, valor }) {
  return (
    <View style={styles.fila}>
      <Text style={styles.filaLabel}>{label}</Text>
      <Text style={styles.filaValor}>{valor}</Text>
    </View>
  )
}

export default function AppointmentDetailScreen({ route, navigation }) {
  const { cita: citaParam, citaId } = route.params

  const [cita, setCita] = useState(citaParam ?? null)
  const [cargando, setCargando] = useState(!citaParam && !!citaId)

  useEffect(() => {
    if (!citaParam && citaId) {
      setCargando(true)
      getCitaById(citaId)
        .then(setCita)
        .catch(() => setCita(null))
        .finally(() => setCargando(false))
    }
  }, [citaId, citaParam])

  if (cargando) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator style={{ flex: 1 }} color={colors.primario} size="large" />
      </SafeAreaView>
    )
  }

  if (!cita) {
    return (
      <SafeAreaView style={styles.safe}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.volver, { paddingHorizontal: 20 }]}>
          <Text style={styles.volverTexto}>{'< Volver'}</Text>
        </TouchableOpacity>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: colors.textoS }}>No se encontró la cita.</Text>
        </View>
      </SafeAreaView>
    )
  }

  const medico = cita.medicos
  const perfil = medico?.perfil
  const horario = cita.horarios_disponibles
  const nombreMedico = `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`
  const fecha = horario?.fecha ? format(parseISO(horario.fecha), "EEEE d 'de' MMMM yyyy", { locale: es }) : '—'
  const hora = horario?.hora_inicio?.slice(0, 5) ?? '—'
  const horaFin = horario?.hora_fin?.slice(0, 5) ?? '—'

  const puedeCanc = cita.estado === 'confirmada'
  const puedeReagendar = cita.estado === 'confirmada'

  const estadoColor = {
    confirmada: colors.exito,
    reprogramada: colors.advertencia,
    completada: colors.textoClaro,
    cancelada: colors.error,
  }[cita.estado] ?? colors.textoClaro

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.volver}>
          <Text style={styles.volverTexto}>{'< Volver'}</Text>
        </TouchableOpacity>

        <Text style={styles.titulo}>Detalle de cita</Text>

        {/* Médico */}
        <View style={styles.medicoCard}>
          {medico?.foto_url ? (
            <Image source={{ uri: medico.foto_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPH]}>
              <Text style={styles.avatarLetra}>{(perfil?.nombre ?? 'D')[0].toUpperCase()}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.medicoNombre}>{nombreMedico}</Text>
            <Text style={styles.medicoEsp}>{medico?.especialidades?.nombre}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: estadoColor + '20' }]}>
            <Text style={[styles.badgeTexto, { color: estadoColor }]}>
              {cita.estado.charAt(0).toUpperCase() + cita.estado.slice(1)}
            </Text>
          </View>
        </View>

        {/* Detalles */}
        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Información de la cita</Text>
          <View style={styles.infoBox}>
            <FilaInfo label="Fecha" valor={fecha} />
            <FilaInfo label="Horario" valor={`${hora} – ${horaFin}`} />
            <FilaInfo label="Motivo" valor={cita.motivo ?? '—'} />
            {cita.para_otra_persona && (
              <>
                <FilaInfo label="Para" valor={cita.nombre_paciente_real ?? '—'} />
                {cita.edad_paciente && <FilaInfo label="Edad" valor={`${cita.edad_paciente} años`} />}
                {cita.genero_paciente && <FilaInfo label="Género" valor={cita.genero_paciente} />}
              </>
            )}
          </View>
        </View>

        {/* Botón reagendar */}
        {puedeReagendar && (
          <TouchableOpacity
            style={styles.btnReagendar}
            onPress={() => navigation.navigate('RescheduleAppointment', { cita })}
          >
            <Text style={styles.btnReagendarTexto}>Reagendar cita</Text>
          </TouchableOpacity>
        )}

        {/* Botón cancelar */}
        {puedeCanc && (
          <TouchableOpacity
            style={styles.btnCancelar}
            onPress={() => navigation.navigate('CancelAppointment', { cita })}
          >
            <Text style={styles.btnCancelarTexto}>Cancelar cita</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  volver: { paddingTop: 12, paddingBottom: 8 },
  volverTexto: { fontSize: 15, color: colors.primario, fontWeight: '500' },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginBottom: 20 },

  medicoCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 8, backgroundColor: colors.fondoGris,
  },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  avatarPH: { backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center' },
  avatarLetra: { fontSize: 22, fontWeight: '700', color: colors.primario },
  medicoNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  medicoEsp: { fontSize: 13, color: colors.textoS },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  badgeTexto: { fontSize: 12, fontWeight: '600' },

  seccion: { marginTop: 24 },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP, marginBottom: 10 },
  infoBox: { borderWidth: 1, borderColor: colors.borde, borderRadius: 8, overflow: 'hidden' },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  filaLabel: { fontSize: 14, color: colors.textoS },
  filaValor: { fontSize: 14, color: colors.textoP, fontWeight: '500', flex: 1, textAlign: 'right' },

  btnReagendar: {
    marginTop: 32, height: 52, borderRadius: 12,
    backgroundColor: colors.primario,
    justifyContent: 'center', alignItems: 'center',
  },
  btnReagendarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
  btnCancelar: {
    marginTop: 12, height: 52, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.error,
    justifyContent: 'center', alignItems: 'center',
  },
  btnCancelarTexto: { color: colors.error, fontSize: 16, fontWeight: '600' },
})
