import React, { useState, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, Image,
  StyleSheet, ScrollView, ActivityIndicator, Modal,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { setLanguage, loadLanguage } from '../../i18n'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../services/supabase'
import { logout } from '../../services/auth.service'
import { useDialog } from '../../context/DialogContext'

function formatearFechaDisplay(isoDate) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

export default function ProfileScreen({ navigation }) {
  const { perfil, session, refreshPerfil } = useAuth()
  const { t } = useTranslation()
  const dialog = useDialog()
  const insets = useSafeAreaInsets()
  const [idiomaActual, setIdiomaActual] = useState('es')
  const [modalIdioma, setModalIdioma] = useState(false)
  const [subiendoFoto, setSubiendoFoto] = useState(false)
  const [fotoUrl, setFotoUrl] = useState(perfil?.foto_url ?? null)

  useEffect(() => {
    loadLanguage().then(() => {
      import('../../i18n').then(mod => {
        const lng = mod.default.language
        if (lng === 'en' || lng === 'es') setIdiomaActual(lng)
      }).catch(() => {})
    }).catch(() => {})
  }, [])

  useEffect(() => { setFotoUrl(perfil?.foto_url ?? null) }, [perfil?.foto_url])

  async function cambiarIdioma(lang) {
    setIdiomaActual(lang)
    setModalIdioma(false)
    await setLanguage(lang)
  }

  async function handleFoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      dialog.alert('Permiso requerido', 'Necesitas permitir acceso a la galería.', 'advertencia')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    })
    if (result.canceled) return

    setSubiendoFoto(true)
    try {
      const uri = result.assets[0].uri
      const path = `avatars/${session.user.id}.jpg`

      const formData = new FormData()
      formData.append('file', { uri, type: 'image/jpeg', name: 'avatar.jpg' })

      const { error: uploadError } = await supabase.storage
        .from('Avatars')
        .upload(path, formData, { contentType: 'image/jpeg', upsert: true })
      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage.from('Avatars').getPublicUrl(path)
      const publicUrl = urlData.publicUrl + '?t=' + Date.now()

      const { error: updateError } = await supabase
        .from('perfiles')
        .update({ foto_url: publicUrl })
        .eq('id', session.user.id)
      if (updateError) throw updateError

      setFotoUrl(publicUrl)
      await refreshPerfil()
    } catch (e) {
      dialog.alert('Error al subir foto', e.message, 'error')
    } finally {
      setSubiendoFoto(false)
    }
  }

  function handleLogout() {
    dialog.confirm({
      titulo: t('cerrar_sesion'),
      mensaje: '¿Estás seguro?',
      tipo: 'pregunta',
      destructivo: true,
      textoConfirmar: t('cerrar_sesion'),
      textoCancelar: t('cancelar'),
      onConfirm: () => logout().catch(() => {}),
    })
  }

  const email = session?.user?.email ?? '—'
  const celularMostrar = perfil?.celular ?? '—'
  const fechaMostrar = perfil?.fecha_nacimiento
    ? formatearFechaDisplay(perfil.fecha_nacimiento)
    : '—'
  const inicial = (perfil?.nombre ?? 'U')[0].toUpperCase()

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.titulo}>{t('perfil')}</Text>

        <View style={styles.avatarWrap}>
          <TouchableOpacity onPress={handleFoto} disabled={subiendoFoto}>
            {fotoUrl ? (
              <Image source={{ uri: fotoUrl }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarLetra}>{inicial}</Text>
              </View>
            )}
            {subiendoFoto && (
              <View style={styles.avatarOverlay}>
                <ActivityIndicator color={colors.fondo} />
              </View>
            )}
            <View style={styles.camaraBtn}>
              <Ionicons name="camera" size={12} color={colors.fondo} />
            </View>
          </TouchableOpacity>
          <Text style={styles.nombreCompleto}>{perfil?.nombre ?? ''} {perfil?.apellido ?? ''}</Text>
          <Text style={styles.emailTexto}>{email}</Text>
        </View>

        {/* Datos personales (solo lectura + botón a pantalla de edición) */}
        <View style={styles.seccion}>
          <View style={styles.seccionTituloWrap}>
            <Ionicons name="person-outline" size={16} color={colors.textoS} />
            <Text style={styles.seccionTitulo}>{t('datos_personales')}</Text>
          </View>
          <View style={styles.infoBox}>
            <FilaInfo label={t('nombre_label')} valor={`${perfil?.nombre ?? '—'} ${perfil?.apellido ?? ''}`} />
            <FilaInfo label={t('celular_label')} valor={celularMostrar} />
            <FilaInfo label={t('nacimiento')} valor={fechaMostrar} />
          </View>
          <TouchableOpacity
            style={styles.editarDatosBtn}
            onPress={() => navigation.navigate('EditPersonalData')}
            activeOpacity={0.85}
          >
            <Ionicons name="pencil-outline" size={16} color={colors.primario} />
            <Text style={styles.editarDatosTexto}>{t('editar_datos_personales')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.seccion}>
          <View style={styles.seccionTituloWrap}>
            <Ionicons name="shield-checkmark-outline" size={16} color={colors.textoS} />
            <Text style={styles.seccionTitulo}>{t('seguridad')}</Text>
          </View>
          <TouchableOpacity style={styles.opcionBtn} onPress={() => navigation.navigate('ChangePassword')}>
            <View style={styles.opcionIzq}>
              <View style={styles.opcionIconWrap}>
                <Ionicons name="lock-closed-outline" size={16} color={colors.primario} />
              </View>
              <Text style={styles.opcionTexto}>{t('cambiar_contrasena')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textoClaro} />
          </TouchableOpacity>
        </View>

        <View style={styles.seccion}>
          <View style={styles.seccionTituloWrap}>
            <Ionicons name="settings-outline" size={16} color={colors.textoS} />
            <Text style={styles.seccionTitulo}>{t('preferencias')}</Text>
          </View>
          <View style={styles.opcionesGrupo}>
            <TouchableOpacity style={[styles.opcionBtn, styles.opcionBtnPrimero]} onPress={() => navigation.navigate('Favoritos')}>
              <View style={styles.opcionIzq}>
                <View style={[styles.opcionIconWrap, { backgroundColor: colors.error + '15' }]}>
                  <Ionicons name="heart-outline" size={16} color={colors.error} />
                </View>
                <Text style={styles.opcionTexto}>{t('mis_favoritos')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textoClaro} />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.opcionBtn, styles.opcionBtnUltimo]} onPress={() => setModalIdioma(true)}>
              <View style={styles.opcionIzq}>
                <View style={[styles.opcionIconWrap, { backgroundColor: colors.advertencia + '15' }]}>
                  <Ionicons name="language-outline" size={16} color={colors.advertencia} />
                </View>
                <Text style={styles.opcionTexto}>{t('idioma')}</Text>
              </View>
              <View style={styles.opcionDer}>
                <Text style={styles.opcionValor}>{idiomaActual === 'es' ? t('idioma_espanol') : t('idioma_ingles')}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textoClaro} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.btnLogout} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color={colors.error} />
          <Text style={styles.btnLogoutTexto}>{t('cerrar_sesion')}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal idioma */}
      <Modal visible={modalIdioma} transparent statusBarTranslucent animationType="slide" onRequestClose={() => setModalIdioma(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} onPress={() => setModalIdioma(false)} />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 24 }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitulo}>{t('selecciona_idioma')}</Text>
            {[
              { cod: 'es', nombre: 'Español', bandera: '🇪🇨' },
              { cod: 'en', nombre: 'English', bandera: '🇺🇸' },
            ].map(({ cod, nombre, bandera }) => (
              <TouchableOpacity
                key={cod}
                style={[styles.idiomaOpcion, idiomaActual === cod && styles.idiomaOpcionActiva]}
                onPress={() => cambiarIdioma(cod)}
              >
                <Text style={styles.idiomaBandera}>{bandera}</Text>
                <Text style={[styles.idiomaNombre, idiomaActual === cod && styles.idiomaNombreActivo]}>
                  {nombre}
                </Text>
                {idiomaActual === cod && (
                  <Ionicons name="checkmark-circle" size={20} color={colors.primario} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

function FilaInfo({ label, valor }) {
  return (
    <View style={styles.fila}>
      <Text style={styles.filaLabel}>{label}</Text>
      <Text style={styles.filaValor}>{valor}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.textoP, paddingTop: 16, marginBottom: 20 },

  avatarWrap: { alignItems: 'center', gap: 6, marginBottom: 28 },
  avatarImg: {
    width: 88, height: 88, borderRadius: 44,
    borderWidth: 3, borderColor: colors.borde,
  },
  avatar: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: colors.borde,
  },
  avatarLetra: { fontSize: 34, fontWeight: '700', color: colors.primario },
  avatarOverlay: {
    position: 'absolute', width: 88, height: 88, borderRadius: 44,
    backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center',
  },
  camaraBtn: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: colors.primario, borderRadius: 14,
    width: 28, height: 28, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: colors.fondo,
  },
  nombreCompleto: { fontSize: 18, fontWeight: '700', color: colors.textoP },
  emailTexto: { fontSize: 13, color: colors.textoS },

  seccion: { marginBottom: 24 },
  seccionTituloWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP },

  infoBox: { borderWidth: 1, borderColor: colors.borde, borderRadius: 12, overflow: 'hidden' },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  filaLabel: { fontSize: 14, color: colors.textoS },
  filaValor: { fontSize: 14, color: colors.textoP, fontWeight: '500' },

  editarDatosBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginTop: 12, height: 48, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.primario, backgroundColor: colors.primarioClaro,
  },
  editarDatosTexto: { fontSize: 14, color: colors.primario, fontWeight: '600' },

  opcionBtn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 14, borderWidth: 1, borderColor: colors.borde, borderRadius: 12,
  },
  opcionIzq: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  opcionIconWrap: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  opcionTexto: { fontSize: 14, color: colors.textoP, fontWeight: '500' },

  btnLogout: {
    marginTop: 8, height: 52, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.error,
    justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 8,
  },
  btnLogoutTexto: { color: colors.error, fontSize: 16, fontWeight: '600' },

  opcionesGrupo: {
    borderWidth: 1, borderColor: colors.borde, borderRadius: 12, overflow: 'hidden',
  },
  opcionBtnPrimero: { borderBottomWidth: 1, borderBottomColor: colors.borde, borderRadius: 0 },
  opcionBtnUltimo: { borderRadius: 0 },
  opcionDer: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  opcionValor: { fontSize: 13, color: colors.textoS },

  // Modal idioma
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: {
    backgroundColor: colors.fondo, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 20, paddingTop: 12,
  },
  modalHandle: {
    width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borde,
    alignSelf: 'center', marginBottom: 16,
  },
  modalTitulo: { fontSize: 18, fontWeight: '700', color: colors.textoP, marginBottom: 16 },
  idiomaOpcion: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.borde,
    marginBottom: 10, backgroundColor: colors.fondoGris,
  },
  idiomaOpcionActiva: { borderColor: colors.primario, backgroundColor: colors.primarioClaro },
  idiomaBandera: { fontSize: 24 },
  idiomaNombre: { flex: 1, fontSize: 15, color: colors.textoP, fontWeight: '500' },
  idiomaNombreActivo: { color: colors.primario, fontWeight: '600' },
})
