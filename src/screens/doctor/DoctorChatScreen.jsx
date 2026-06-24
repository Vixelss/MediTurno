import React, { useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Image, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { getConversacionesDoctor } from '../../services/doctor.service'

function ConvCard({ conv, onPress }) {
  const paciente = conv.perfiles
  const nombreP = paciente ? `${paciente.nombre} ${paciente.apellido}` : 'Paciente'
  const horario = conv.horarios_disponibles
  const fechaCita = horario?.fecha
    ? format(parseISO(horario.fecha), "d MMM yyyy", { locale: es })
    : null
  const horaCita = horario?.hora_inicio?.slice(0, 5)
  const ultimoMsj = conv.ultimoMensaje
    ? format(parseISO(conv.ultimoMensaje), "d MMM · HH:mm", { locale: es })
    : null
  const soloLectura = conv.estado === 'completada'

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardTop}>
        <View style={styles.avatarWrap}>
          {paciente?.foto_url ? (
            <Image source={{ uri: paciente.foto_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPH]}>
              <Text style={styles.avatarLetra}>{(paciente?.nombre ?? 'P')[0].toUpperCase()}</Text>
            </View>
          )}
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardNombre} numberOfLines={1}>{nombreP}</Text>
          {(fechaCita || horaCita) && (
            <View style={styles.metaFila}>
              <Ionicons name="calendar-outline" size={12} color={colors.textoS} />
              <Text style={styles.metaTexto}>
                {fechaCita}{horaCita ? ` · ${horaCita}` : ''}
              </Text>
            </View>
          )}
        </View>
        <View style={[styles.badge, { backgroundColor: conv.estado === 'confirmada' ? colors.exito + '20' : colors.textoClaro + '20' }]}>
          <Text style={[styles.badgeTexto, { color: conv.estado === 'confirmada' ? colors.exito : colors.textoClaro }]}>
            {conv.estado.charAt(0).toUpperCase() + conv.estado.slice(1)}
          </Text>
        </View>
      </View>

      {conv.motivo ? (
        <View style={styles.motivoFila}>
          <Ionicons name="document-text-outline" size={12} color={colors.textoClaro} />
          <Text style={styles.motivoTexto} numberOfLines={1}>{conv.motivo}</Text>
        </View>
      ) : null}

      <View style={styles.pieFila}>
        {ultimoMsj ? (
          <View style={styles.metaFila}>
            <Ionicons name="chatbubble-ellipses-outline" size={12} color={colors.textoClaro} />
            <Text style={styles.ultimoMsjTexto}>Último mensaje: {ultimoMsj}</Text>
          </View>
        ) : <View />}
        {soloLectura && (
          <View style={styles.soloLecturaFila}>
            <Ionicons name="lock-closed-outline" size={11} color={colors.textoClaro} />
            <Text style={styles.soloLecturaTexto}>Solo lectura</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  )
}

export default function DoctorChatScreen({ navigation }) {
  const { session } = useAuth()
  const [conversaciones, setConversaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const cargar = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setCargando(true)
    try {
      const data = await getConversacionesDoctor(session.user.id)
      setConversaciones(data)
    } catch {
      setConversaciones([])
    } finally {
      setCargando(false)
      setRefreshing(false)
    }
  }, [session])

  useFocusEffect(useCallback(() => { cargar() }, [cargar]))

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Pacientes</Text>
        <Text style={styles.subtitulo}>Conversaciones activas</Text>
      </View>

      <FlatList
        data={conversaciones}
        keyExtractor={c => c.id}
        contentContainerStyle={styles.lista}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => cargar(true)} tintColor={colors.primario} colors={[colors.primario]} />}
        ListEmptyComponent={
          !cargando ? (
            <View style={styles.vacio}>
              <Ionicons name="chatbubbles-outline" size={52} color={colors.textoClaro} />
              <Text style={styles.vacioTitulo}>Sin conversaciones</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <ConvCard
            conv={item}
            onPress={() => navigation.navigate('DoctorChatConversacion', {
              // Solo se puede escribir en citas confirmadas; las completadas son solo lectura.
              bloqueado: item.estado === 'completada',
              cita: {
                ...item,
                medicos: { id: session.user.id },
              },
            })}
          />
        )}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },
  header: {
    paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14,
    backgroundColor: colors.fondo, borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 13, color: colors.textoS, marginTop: 1 },

  lista: { padding: 16, gap: 10 },
  vacio: { alignItems: 'center', paddingTop: 60, gap: 10 },
  vacioTitulo: { fontSize: 17, fontWeight: '600', color: colors.textoP },

  card: {
    backgroundColor: colors.fondo, borderRadius: 12, padding: 14, gap: 10,
    borderWidth: 1, borderColor: colors.borde,
    shadowColor: '#1E293B', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarWrap: {},
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: colors.borde },
  avatarPH: {
    backgroundColor: colors.exito + '20', justifyContent: 'center',
    alignItems: 'center', borderColor: colors.exito + '30',
  },
  avatarLetra: { fontSize: 18, fontWeight: '700', color: colors.exito },
  cardInfo: { flex: 1 },
  cardNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  metaFila: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  metaTexto: { fontSize: 12, color: colors.textoS },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  badgeTexto: { fontSize: 11, fontWeight: '600' },

  motivoFila: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.fondoGris, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7,
  },
  motivoTexto: { fontSize: 12, color: colors.textoS, flex: 1, fontStyle: 'italic' },

  pieFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ultimoMsjTexto: { fontSize: 11, color: colors.textoClaro },
  soloLecturaFila: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  soloLecturaTexto: { fontSize: 11, color: colors.textoClaro },
})
