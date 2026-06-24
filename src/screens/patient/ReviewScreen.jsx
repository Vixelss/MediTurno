import React, { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, TextInput,
  Image, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../../constants/colors'
import { crearCalificacion } from '../../services/reviews.service'
import { useAuth } from '../../context/AuthContext'
import { useDialog } from '../../context/DialogContext'

export default function ReviewScreen({ route, navigation }) {
  const { cita } = route.params
  const { session } = useAuth()
  const { t } = useTranslation()
  const dialog = useDialog()
  const [estrellas, setEstrellas] = useState(0)
  const [comentario, setComentario] = useState('')
  const [enviando, setEnviando] = useState(false)

  const medico = cita.medicos
  const perfil = medico?.perfil
  const nombre = `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`

  async function enviar() {
    if (estrellas === 0) {
      dialog.alert(t('selecciona_calificacion'), 'Por favor elige entre 1 y 5 estrellas.', 'advertencia')
      return
    }
    setEnviando(true)
    try {
      await crearCalificacion({
        citaId: cita.id,
        pacienteId: session.user.id,
        medicoId: medico.id,
        estrellas,
        comentario,
      })
      navigation.goBack()
    } catch (e) {
      if (e.message?.includes('unique')) {
        dialog.alert(t('ya_calificaste'), 'Ya enviaste una reseña para esta cita.', 'advertencia')
      } else {
        dialog.alert('Error', e.message, 'error')
      }
    } finally {
      setEnviando(false)
    }
  }

  const etiquetaEstrellas = ['', t('estrella_1'), t('estrella_2'), t('estrella_3'), t('estrella_4'), t('estrella_5')]

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Back */}
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>

          <Text style={styles.titulo}>{t('calificar_atencion')}</Text>
          <Text style={styles.subtitulo}>{t('tu_opinion_ayuda')}</Text>

          {/* Doctor */}
          <View style={styles.medicoCard}>
            {medico?.foto_url ? (
              <Image source={{ uri: medico.foto_url }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPH]}>
                <Text style={styles.avatarLetra}>{(perfil?.nombre ?? 'D')[0].toUpperCase()}</Text>
              </View>
            )}
            <View>
              <Text style={styles.medicoNombre}>{nombre}</Text>
              <Text style={styles.medicoEsp}>{medico?.especialidades?.nombre}</Text>
            </View>
          </View>

          {/* Stars */}
          <View style={styles.starsCard}>
            <Text style={styles.starsLabel}>{t('como_experiencia')}</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map(n => (
                <TouchableOpacity
                  key={n}
                  onPress={() => setEstrellas(n)}
                  activeOpacity={0.7}
                  style={styles.starBtn}
                >
                  <Ionicons
                    name={n <= estrellas ? 'star' : 'star-outline'}
                    size={40}
                    color={n <= estrellas ? colors.advertencia : colors.borde}
                  />
                </TouchableOpacity>
              ))}
            </View>
            {estrellas > 0 && (
              <Text style={styles.etiquetaEstrellas}>{etiquetaEstrellas[estrellas]}</Text>
            )}
          </View>

          {/* Comentario */}
          <View style={styles.comentarioCard}>
            <Text style={styles.comentarioLabel}>{t('comentario_opcional')}</Text>
            <TextInput
              style={styles.comentarioInput}
              placeholder={t('cuentanos_experiencia')}
              placeholderTextColor={colors.textoClaro}
              multiline
              numberOfLines={4}
              value={comentario}
              onChangeText={setComentario}
              maxLength={500}
              textAlignVertical="top"
            />
            <Text style={styles.charCount}>{comentario.length}/500</Text>
          </View>

          <TouchableOpacity
            style={[styles.btnEnviar, (enviando || estrellas === 0) && styles.btnDeshabilitado]}
            onPress={enviar}
            disabled={enviando || estrellas === 0}
            activeOpacity={0.85}
          >
            {enviando
              ? <ActivityIndicator color={colors.fondo} />
              : <>
                  <Ionicons name="send" size={17} color={colors.fondo} />
                  <Text style={styles.btnEnviarTexto}>{t('enviar_resena')}</Text>
                </>
            }
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
    marginTop: 12, marginBottom: 16,
  },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 14, color: colors.textoS, marginTop: 4, marginBottom: 24 },

  medicoCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: 16, borderRadius: 14, backgroundColor: colors.fondoGris,
    borderWidth: 1, borderColor: colors.borde, marginBottom: 24,
  },
  avatar: {
    width: 56, height: 56, borderRadius: 28,
    borderWidth: 2, borderColor: colors.borde,
  },
  avatarPH: {
    backgroundColor: colors.primarioClaro, justifyContent: 'center',
    alignItems: 'center', borderColor: colors.primarioClaro,
  },
  avatarLetra: { fontSize: 22, fontWeight: '700', color: colors.primario },
  medicoNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  medicoEsp: { fontSize: 13, color: colors.textoS, marginTop: 2 },

  starsCard: {
    padding: 20, borderRadius: 16, borderWidth: 1, borderColor: colors.borde,
    alignItems: 'center', gap: 12, marginBottom: 20,
    backgroundColor: colors.fondoGris,
  },
  starsLabel: { fontSize: 14, fontWeight: '600', color: colors.textoP },
  starsRow: { flexDirection: 'row', gap: 8 },
  starBtn: { padding: 4 },
  etiquetaEstrellas: {
    fontSize: 15, fontWeight: '700', color: colors.advertencia,
  },

  comentarioCard: {
    borderWidth: 1, borderColor: colors.borde, borderRadius: 14,
    padding: 14, marginBottom: 28, gap: 8,
  },
  comentarioLabel: { fontSize: 14, fontWeight: '600', color: colors.textoP },
  comentarioInput: {
    fontSize: 14, color: colors.textoP, lineHeight: 22, minHeight: 96,
  },
  charCount: { fontSize: 11, color: colors.textoClaro, textAlign: 'right' },

  btnEnviar: {
    height: 52, backgroundColor: colors.primario, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8,
  },
  btnDeshabilitado: { opacity: 0.5 },
  btnEnviarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
