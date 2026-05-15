import React, { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'
import { getMedicoById } from '../../services/doctors.service'

function Estrellas({ valor }) {
  return (
    <Text style={{ color: colors.advertencia, fontSize: 16 }}>
      {'★'.repeat(Math.round(valor))}{'☆'.repeat(5 - Math.round(valor))}
      <Text style={{ color: colors.textoS, fontSize: 14 }}> {Number(valor).toFixed(1)}</Text>
    </Text>
  )
}

function InfoFila({ label, valor }) {
  return (
    <View style={styles.infoFila}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValor}>{valor}</Text>
    </View>
  )
}

export default function DoctorProfileScreen({ route, navigation }) {
  const { medicoId } = route.params ?? {}
  const [medico, setMedico] = useState(route.params?.medico ?? null)
  const [cargando, setCargando] = useState(!route.params?.medico)

  useEffect(() => {
    if (!medico && medicoId) {
      getMedicoById(medicoId)
        .then(setMedico)
        .catch(() => {})
        .finally(() => setCargando(false))
    }
  }, [medicoId])

  if (cargando) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primario} size="large" />
      </View>
    )
  }
  if (!medico) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.textoS }}>No se encontró el médico.</Text>
      </View>
    )
  }

  const nombre = `Dr${medico.genero === 'femenino' ? 'a' : ''}. ${medico.perfil?.nombre ?? ''} ${medico.perfil?.apellido ?? ''}`

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.volver}>
          <Text style={styles.volverTexto}>{'< Volver'}</Text>
        </TouchableOpacity>

        <View style={styles.avatarWrap}>
          {medico.foto_url ? (
            <Image source={{ uri: medico.foto_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarLetra}>
                {(medico.perfil?.nombre ?? 'D')[0].toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={styles.nombre}>{nombre}</Text>
          <Text style={styles.especialidad}>{medico.especialidades?.nombre}</Text>
          <Estrellas valor={medico.calificacion_promedio ?? 0} />
        </View>

        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Sobre el médico</Text>
          <Text style={styles.descripcion}>{medico.descripcion}</Text>
        </View>

        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Información</Text>
          <View style={styles.infoBox}>
            <InfoFila label="Experiencia" valor={`${medico.anios_experiencia} años`} />
            <InfoFila label="Días de atención" valor={medico.dias_atencion} />
            <InfoFila
              label="Horario"
              valor={`${medico.hora_inicio?.slice(0, 5)} – ${medico.hora_fin?.slice(0, 5)}`}
            />
            <InfoFila label="Género" valor={medico.genero === 'femenino' ? 'Femenino' : 'Masculino'} />
          </View>
        </View>

        <TouchableOpacity
          style={styles.btnAgendar}
          onPress={() => navigation.navigate('BookAppointment', { medico })}
        >
          <Text style={styles.btnAgendarTexto}>Agendar cita</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  volver: { paddingTop: 12, paddingBottom: 8 },
  volverTexto: { fontSize: 15, color: colors.primario, fontWeight: '500' },

  avatarWrap: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  avatar: { width: 88, height: 88, borderRadius: 44 },
  avatarPlaceholder: { backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center' },
  avatarLetra: { fontSize: 32, fontWeight: '700', color: colors.primario },
  nombre: { fontSize: 20, fontWeight: '700', color: colors.textoP, textAlign: 'center' },
  especialidad: { fontSize: 15, color: colors.textoS },

  seccion: { marginTop: 24 },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP, marginBottom: 10 },
  descripcion: { fontSize: 14, color: colors.textoS, lineHeight: 22 },

  infoBox: { borderWidth: 1, borderColor: colors.borde, borderRadius: 8, overflow: 'hidden' },
  infoFila: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  infoLabel: { fontSize: 14, color: colors.textoS },
  infoValor: { fontSize: 14, color: colors.textoP, fontWeight: '500' },

  btnAgendar: {
    marginTop: 32, height: 52, backgroundColor: colors.primario,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  btnAgendarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
