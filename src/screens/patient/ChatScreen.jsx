import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Image, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { getConversaciones } from '../../services/chat.service'

function ConversacionCard({ conv, userId, onPress }) {
  const medico = conv.medicos
  const perfil = medico?.perfil
  const nombre = `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`
  const fecha = conv.horarios_disponibles?.fecha
    ? format(parseISO(conv.horarios_disponibles.fecha), "d MMM", { locale: es })
    : null

  const badgeEstado = {
    confirmada: { color: colors.exito, texto: 'Confirmada' },
    completada: { color: colors.textoClaro, texto: 'Completada' },
  }[conv.estado] ?? { color: colors.textoClaro, texto: conv.estado }

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.avatarWrap}>
        {medico?.foto_url ? (
          <Image source={{ uri: medico.foto_url }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPH]}>
            <Text style={styles.avatarLetra}>{(perfil?.nombre ?? 'D')[0].toUpperCase()}</Text>
          </View>
        )}
        <View style={[styles.estadoPunto, { backgroundColor: badgeEstado.color }]} />
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardNombre} numberOfLines={1}>{nombre}</Text>
        <Text style={styles.cardEsp}>{medico?.especialidades?.nombre}</Text>
        {fecha && (
          <View style={styles.fechaFila}>
            <Ionicons name="calendar-outline" size={11} color={colors.textoClaro} />
            <Text style={styles.fechaTexto}>{fecha}</Text>
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textoClaro} />
    </TouchableOpacity>
  )
}

export default function ChatScreen({ navigation }) {
  const { session } = useAuth()
  const [conversaciones, setConversaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const cargar = useCallback(async (isRefresh = false) => {
    if (!session?.user?.id) return
    if (isRefresh) setRefreshing(true)
    else setCargando(true)
    try {
      const data = await getConversaciones(session.user.id)
      setConversaciones(data)
    } catch {
      setConversaciones([])
    } finally {
      setCargando(false)
      setRefreshing(false)
    }
  }, [session])

  useEffect(() => { cargar() }, [cargar])

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => cargar())
    return unsub
  }, [navigation, cargar])

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.primario} />
        </TouchableOpacity>
        <View>
          <Text style={styles.titulo}>Conversaciones</Text>
          <Text style={styles.subtitulo}>Mensajes con tus médicos</Text>
        </View>
      </View>

      <FlatList
        data={conversaciones}
        keyExtractor={c => c.id}
        contentContainerStyle={styles.lista}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => cargar(true)}
            tintColor={colors.primario}
            colors={[colors.primario]}
          />
        }
        ListEmptyComponent={
          !cargando ? (
            <View style={styles.vacio}>
              <Ionicons name="chatbubbles-outline" size={52} color={colors.textoClaro} />
              <Text style={styles.vacioTitulo}>Sin conversaciones</Text>
              <Text style={styles.vacioSub}>Las conversaciones aparecen aquí cuando agendes citas</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <ConversacionCard
            conv={item}
            userId={session.user.id}
            onPress={() => navigation.navigate('ChatConversacion', { cita: item })}
          />
        )}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14,
    backgroundColor: colors.fondo,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 13, color: colors.textoS, marginTop: 1 },

  lista: { padding: 16, gap: 10 },

  card: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: 14, backgroundColor: colors.fondo, borderRadius: 14,
    borderWidth: 1, borderColor: colors.borde,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: colors.borde,
  },
  avatarPH: {
    backgroundColor: colors.primarioClaro, justifyContent: 'center',
    alignItems: 'center', borderColor: colors.primarioClaro,
  },
  avatarLetra: { fontSize: 20, fontWeight: '700', color: colors.primario },
  estadoPunto: {
    position: 'absolute', bottom: 0, right: 0,
    width: 12, height: 12, borderRadius: 6,
    borderWidth: 2, borderColor: colors.fondo,
  },
  cardInfo: { flex: 1 },
  cardNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  cardEsp: { fontSize: 13, color: colors.textoS, marginTop: 2 },
  fechaFila: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  fechaTexto: { fontSize: 11, color: colors.textoClaro },

  vacio: { alignItems: 'center', paddingTop: 60, gap: 10 },
  vacioTitulo: { fontSize: 17, fontWeight: '600', color: colors.textoP, marginTop: 4 },
  vacioSub: { fontSize: 14, color: colors.textoS, textAlign: 'center', paddingHorizontal: 32 },
})
