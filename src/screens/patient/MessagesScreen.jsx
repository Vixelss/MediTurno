import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Image, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { format, parseISO } from 'date-fns'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { getConversaciones } from '../../services/chat.service'
import { useTranslation } from 'react-i18next'
import { getDateLocale } from '../../i18n'

const ESTADOS_BLOQUEADOS = ['completada', 'cancelada']

function ConvCard({ conv, onPress, t }) {
  const medico = conv.medicos
  const perfil = medico?.perfil
  const nombre = perfil
    ? `Dr${medico.genero === 'femenino' ? 'a' : ''}. ${perfil.nombre} ${perfil.apellido}`
    : 'Médico'
  const especialidad = medico?.especialidades?.nombre ?? ''
  const horario = conv.horarios_disponibles
  const fechaCita = horario?.fecha
    ? format(parseISO(horario.fecha), "d MMM yyyy", { locale: getDateLocale() })
    : null
  const horaCita = horario?.hora_inicio?.slice(0, 5)
  const ultimoMsj = conv.ultimoMensaje
    ? format(parseISO(conv.ultimoMensaje), "d MMM · HH:mm", { locale: getDateLocale() })
    : null
  const bloqueado = ESTADOS_BLOQUEADOS.includes(conv.estado)

  const estadoColors = {
    confirmada: colors.exito,
    completada: colors.textoClaro,
    cancelada: colors.error,
    reprogramada: colors.advertencia,
  }
  const estadoColor = estadoColors[conv.estado] ?? colors.textoClaro

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardTop}>
        <View style={styles.avatarWrap}>
          {medico?.foto_url ? (
            <Image source={{ uri: medico.foto_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPH]}>
              <Text style={styles.avatarLetra}>{(perfil?.nombre ?? 'D')[0].toUpperCase()}</Text>
            </View>
          )}
          <View style={[styles.estadoDot, { backgroundColor: estadoColor }]} />
        </View>

        <View style={styles.cardInfo}>
          <Text style={styles.cardNombre} numberOfLines={1}>{nombre}</Text>
          <Text style={styles.cardEsp} numberOfLines={1}>{especialidad}</Text>
          {(fechaCita || horaCita) && (
            <View style={styles.metaFila}>
              <Ionicons name="calendar-outline" size={12} color={colors.textoS} />
              <Text style={styles.metaTexto}>{fechaCita}{horaCita ? ` · ${horaCita}` : ''}</Text>
            </View>
          )}
        </View>

        <Ionicons name="chevron-forward" size={16} color={colors.textoClaro} />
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
            <Text style={styles.ultimoMsjTexto}>{ultimoMsj}</Text>
          </View>
        ) : <View />}
        {bloqueado && (
          <View style={styles.bloqueadoFila}>
            <Ionicons name="lock-closed-outline" size={11} color={colors.textoClaro} />
            <Text style={styles.bloqueadoTexto}>{t('solo_lectura')}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  )
}

export default function MessagesScreen({ navigation }) {
  const { session } = useAuth()
  const { t } = useTranslation()
  const [convs, setConvs] = useState([])
  const [cargando, setCargando] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const cargar = useCallback(async (isRefresh = false) => {
    if (!session?.user?.id) return
    if (isRefresh) setRefreshing(true)
    else setCargando(true)
    try {
      const data = await getConversaciones(session.user.id)
      setConvs(data)
    } catch {
      setConvs([])
    } finally {
      setCargando(false)
      setRefreshing(false)
    }
  }, [session])

  useEffect(() => { cargar() }, [cargar])

  useFocusEffect(useCallback(() => { cargar() }, [cargar]))

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.titulo}>{t('mensajes')}</Text>
        <Text style={styles.subtitulo}>{t('conversaciones_sub')}</Text>
      </View>

      <FlatList
        data={convs}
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
              <Text style={styles.vacioTitulo}>{t('sin_conversaciones')}</Text>
              <Text style={styles.vacioSub}>{t('chats_apareceran')}</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <ConvCard
            conv={item}
            t={t}
            onPress={() => navigation.navigate('MessagesConversacion', {
              cita: item,
              bloqueado: ESTADOS_BLOQUEADOS.includes(item.estado),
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
    backgroundColor: colors.fondo,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 13, color: colors.textoS, marginTop: 1 },

  lista: { padding: 16, gap: 10, flexGrow: 1 },
  vacio: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 10 },
  vacioTitulo: { fontSize: 17, fontWeight: '600', color: colors.textoP },
  vacioSub: { fontSize: 14, color: colors.textoS, textAlign: 'center' },

  card: {
    backgroundColor: colors.fondo, borderRadius: 12, padding: 14, gap: 10,
    borderWidth: 1, borderColor: colors.borde,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarWrap: { position: 'relative' },
  avatar: { width: 50, height: 50, borderRadius: 25, borderWidth: 2, borderColor: colors.borde },
  avatarPH: {
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
    borderColor: colors.primarioClaro,
  },
  avatarLetra: { fontSize: 20, fontWeight: '700', color: colors.primario },
  estadoDot: {
    position: 'absolute', bottom: 1, right: 1,
    width: 12, height: 12, borderRadius: 6,
    borderWidth: 2, borderColor: colors.fondo,
  },

  cardInfo: { flex: 1 },
  cardNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  cardEsp: { fontSize: 13, color: colors.textoS, marginTop: 1 },
  metaFila: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  metaTexto: { fontSize: 12, color: colors.textoS },

  motivoFila: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.fondoGris, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7,
  },
  motivoTexto: { fontSize: 12, color: colors.textoS, flex: 1, fontStyle: 'italic' },

  pieFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ultimoMsjTexto: { fontSize: 11, color: colors.textoClaro },
  bloqueadoFila: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bloqueadoTexto: { fontSize: 11, color: colors.textoClaro },
})
