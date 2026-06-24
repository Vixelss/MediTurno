import React, { useEffect, useState, useRef, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, KeyboardAvoidingView, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { format, parseISO } from 'date-fns'
import { supabase } from '../../services/supabase'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { getMensajes, enviarMensaje, marcarMensajesLeidos, suscribirMensajes } from '../../services/chat.service'
import { useTranslation } from 'react-i18next'

function Mensaje({ msg, esPropio }) {
  const hora = msg.created_at
    ? format(parseISO(msg.created_at), 'HH:mm')
    : ''

  return (
    <View style={[styles.msgWrap, esPropio ? styles.msgPropioWrap : styles.msgAjenoWrap]}>
      <View style={[styles.msgBurbuja, esPropio ? styles.msgPropio : styles.msgAjeno]}>
        <Text style={[styles.msgTexto, esPropio && styles.msgTextoProp]}>{msg.contenido}</Text>
        <View style={styles.msgMeta}>
          <Text style={[styles.msgHora, esPropio && styles.msgHoraProp]}>{hora}</Text>
          {esPropio && (
            <Ionicons
              name={msg.leido ? 'checkmark-done' : 'checkmark'}
              size={13}
              color={msg.leido ? colors.exito : colors.fondo + '90'}
            />
          )}
        </View>
      </View>
    </View>
  )
}

export default function ChatConversacionScreen({ route, navigation }) {
  const { cita, bloqueado = false } = route.params
  const { session } = useAuth()
  const [mensajes, setMensajes] = useState([])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [escribiendo, setEscribiendo] = useState(false)
  const flatRef = useRef()
  const channelRef = useRef()
  const presenceRef = useRef()

  const { t } = useTranslation()
  const medico = cita.medicos
  const perfil = medico?.perfil

  // ¿Quién está viendo el chat? Si el usuario es el médico de la cita, la contraparte
  // mostrada es el paciente; si es el paciente, la contraparte es el médico.
  const esDoctor = medico?.id === session.user.id
  const pacienteInfo = cita.perfiles
  const nombre = esDoctor
    ? (pacienteInfo ? `${pacienteInfo.nombre ?? ''} ${pacienteInfo.apellido ?? ''}`.trim() : 'Paciente')
    : `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`
  const fotoContraparte = esDoctor ? pacienteInfo?.foto_url : medico?.foto_url
  const inicialContraparte = (esDoctor ? (pacienteInfo?.nombre ?? 'P') : (perfil?.nombre ?? 'D'))[0].toUpperCase()
  const subtituloContraparte = esDoctor ? 'Paciente' : (medico?.especialidades?.nombre ?? '')

  const cargar = useCallback(async () => {
    try {
      const data = await getMensajes(cita.id)
      setMensajes(data)
      await marcarMensajesLeidos(cita.id, session.user.id)
    } catch {}
  }, [cita.id, session])

  useEffect(() => {
    cargar()

    // Suscripción a nuevos mensajes
    channelRef.current = suscribirMensajes(cita.id, nuevoMsg => {
      setMensajes(prev => {
        if (prev.find(m => m.id === nuevoMsg.id)) return prev
        return [...prev, nuevoMsg]
      })
      if (nuevoMsg.remitente_id !== session.user.id) {
        marcarMensajesLeidos(cita.id, session.user.id).catch(() => {})
      }
    })

    // Canal de presencia para "está escribiendo"
    presenceRef.current = supabase.channel(`typing:${cita.id}`)
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.userId !== session.user.id) {
          setEscribiendo(true)
          setTimeout(() => setEscribiendo(false), 2500)
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channelRef.current)
      supabase.removeChannel(presenceRef.current)
    }
  }, [cita.id, session, cargar])

  async function handleEnviar() {
    const contenido = texto.trim()
    if (!contenido || enviando) return
    setTexto('')
    setEnviando(true)
    try {
      const nuevo = await enviarMensaje(cita.id, session.user.id, contenido)
      setMensajes(prev => {
        if (prev.find(m => m.id === nuevo.id)) return prev
        return [...prev, nuevo]
      })
    } catch {} finally {
      setEnviando(false)
    }
  }

  function onChangeTexto(t) {
    setTexto(t)
    // Broadcast typing
    presenceRef.current?.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: session.user.id },
    })
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.primario} />
        </TouchableOpacity>
        <View style={styles.avatarMini}>
          {fotoContraparte ? (
            <Image source={{ uri: fotoContraparte }} style={styles.avatarMiniImg} />
          ) : (
            <View style={[styles.avatarMiniImg, styles.avatarMiniPH]}>
              <Text style={styles.avatarMiniLetra}>{inicialContraparte}</Text>
            </View>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerNombre} numberOfLines={1}>{nombre}</Text>
          {escribiendo
            ? <Text style={styles.escribiendoTexto}>{t('esta_escribiendo')}</Text>
            : <Text style={styles.headerEsp}>{subtituloContraparte}</Text>
          }
        </View>
      </View>

      {/* El tab bar se oculta en esta pantalla, así que el chat ocupa todo el alto.
          Con 'padding' en ambas plataformas el input sube por encima del teclado. */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatRef}
          data={mensajes}
          keyExtractor={m => m.id}
          contentContainerStyle={styles.lista}
          onContentSizeChange={() => flatRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => flatRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.vacio}>
              <Ionicons name="chatbubble-ellipses-outline" size={40} color={colors.textoClaro} />
              <Text style={styles.vacioTexto}>{t('comienza_conversacion')}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Mensaje msg={item} esPropio={item.remitente_id === session.user.id} />
          )}
        />

        {/* Input o banner de solo lectura */}
        {bloqueado ? (
          <View style={styles.bloqueadoBanner}>
            <Ionicons name="lock-closed-outline" size={14} color={colors.textoClaro} />
            <Text style={styles.bloqueadoTexto}>{t('solo_lectura_chat')}</Text>
          </View>
        ) : (
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder={t('escribir_mensaje')}
              placeholderTextColor={colors.textoClaro}
              value={texto}
              onChangeText={onChangeTexto}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!texto.trim() || enviando) && styles.sendBtnDisabled]}
              onPress={handleEnviar}
              disabled={!texto.trim() || enviando}
            >
              <Ionicons name="send" size={18} color={colors.fondo} />
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 14, paddingVertical: 12,
    backgroundColor: colors.fondo,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarMini: {},
  avatarMiniImg: {
    width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: colors.borde,
  },
  avatarMiniPH: {
    backgroundColor: colors.primarioClaro, justifyContent: 'center',
    alignItems: 'center', borderColor: colors.primarioClaro,
  },
  avatarMiniLetra: { fontSize: 15, fontWeight: '700', color: colors.primario },
  headerNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  headerEsp: { fontSize: 12, color: colors.textoS },
  escribiendoTexto: { fontSize: 12, color: colors.primario, fontStyle: 'italic' },

  lista: { padding: 12, gap: 6, flexGrow: 1 },

  msgWrap: { width: '100%' },
  msgPropioWrap: { alignItems: 'flex-end' },
  msgAjenoWrap: { alignItems: 'flex-start' },
  msgBurbuja: {
    maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 16, gap: 4,
  },
  msgPropio: {
    backgroundColor: colors.primario,
    borderBottomRightRadius: 4,
  },
  msgAjeno: {
    backgroundColor: colors.fondo,
    borderWidth: 1, borderColor: colors.borde,
    borderBottomLeftRadius: 4,
  },
  msgTexto: { fontSize: 14, color: colors.textoP, lineHeight: 20 },
  msgTextoProp: { color: colors.fondo },
  msgMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  msgHora: { fontSize: 10, color: colors.textoClaro },
  msgHoraProp: { color: colors.fondo + 'AA' },

  vacio: { alignItems: 'center', paddingTop: 40, gap: 8 },
  vacioTexto: { fontSize: 14, color: colors.textoClaro },

  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8,
    paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: colors.fondo,
    borderTopWidth: 1, borderTopColor: colors.borde,
  },
  input: {
    flex: 1, minHeight: 42, maxHeight: 100,
    borderWidth: 1, borderColor: colors.borde, borderRadius: 21,
    paddingHorizontal: 16, paddingVertical: 10,
    fontSize: 14, color: colors.textoP,
    backgroundColor: colors.fondoGris,
  },
  sendBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: colors.primario,
    justifyContent: 'center', alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  bloqueadoBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 12, backgroundColor: colors.fondoGris,
    borderTopWidth: 1, borderTopColor: colors.borde,
  },
  bloqueadoTexto: { fontSize: 13, color: colors.textoClaro },
})
