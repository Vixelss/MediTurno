import React, { useState, useEffect, useCallback } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  ScrollView, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import * as ImagePicker from 'expo-image-picker'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../services/supabase'
import { logout } from '../../services/auth.service'
import { actualizarPerfilMedico, getDatosMedico } from '../../services/doctor.service'
import { useDialog } from '../../context/DialogContext'

function formatearFechaDisplay(isoDate) {
  if (!isoDate) return '—'
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

function Estrellas({ valor }) {
  const llenas = Math.round(valor ?? 0)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <Ionicons key={i} name={i <= llenas ? 'star' : 'star-outline'} size={15}
          color={i <= llenas ? colors.advertencia : colors.borde} />
      ))}
      <Text style={{ color: colors.textoS, fontSize: 13, marginLeft: 4, fontWeight: '600' }}>
        {Number(valor ?? 0).toFixed(1)}
      </Text>
    </View>
  )
}

function FilaInfo({ label, valor }) {
  return (
    <View style={styles.fila}>
      <Text style={styles.filaLabel}>{label}</Text>
      <Text style={styles.filaValor} numberOfLines={2}>{valor || '—'}</Text>
    </View>
  )
}

export default function DoctorProfileEditScreen({ navigation }) {
  const { perfil, session, refreshPerfil } = useAuth()
  const dialog = useDialog()

  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [subiendoFoto, setSubiendoFoto] = useState(false)
  const [fotoUrl, setFotoUrl] = useState(perfil?.foto_url ?? null)

  const cargar = useCallback(async () => {
    if (!session?.user?.id) return
    setCargando(true)
    try {
      const d = await getDatosMedico(session.user.id)
      setDatos(d)
    } catch {
      // si falla, igual mostramos los datos de perfiles
    } finally {
      setCargando(false)
    }
  }, [session])

  useFocusEffect(useCallback(() => { cargar() }, [cargar]))
  useEffect(() => { setFotoUrl(perfil?.foto_url ?? null) }, [perfil?.foto_url])

  async function handleFoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      dialog.alert('Permiso requerido', 'Necesitas permitir acceso a la galería.', 'advertencia')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7,
    })
    if (result.canceled) return

    setSubiendoFoto(true)
    try {
      const uri = result.assets[0].uri
      const path = `perfiles/${session.user.id}.jpg`
      const formData = new FormData()
      formData.append('file', { uri, type: 'image/jpeg', name: 'perfil.jpg' })

      const { error: uploadError } = await supabase.storage
        .from('Perfiles')
        .upload(path, formData, { contentType: 'image/jpeg', upsert: true })
      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage.from('Perfiles').getPublicUrl(path)
      const publicUrl = urlData.publicUrl + '?t=' + Date.now()
      setFotoUrl(publicUrl)
      await actualizarPerfilMedico(session.user.id, { fotoUrl: publicUrl })
      await refreshPerfil()
    } catch (e) {
      dialog.alert('Error al subir foto', e.message, 'error')
    } finally {
      setSubiendoFoto(false)
    }
  }

  function handleLogout() {
    dialog.confirm({
      titulo: 'Cerrar sesión',
      mensaje: '¿Estás seguro?',
      tipo: 'pregunta',
      destructivo: true,
      textoConfirmar: 'Cerrar sesión',
      textoCancelar: 'Cancelar',
      onConfirm: () => logout().catch(() => {}),
    })
  }

  const inicial = (perfil?.nombre ?? 'D')[0].toUpperCase()
  const nombre = `Dr${datos?.genero === 'femenino' ? 'a' : ''}. ${perfil?.nombre ?? ''} ${perfil?.apellido ?? ''}`
  const email = session?.user?.email ?? '—'
  const consultorio = datos?.consultorio
  const horario = datos
    ? `${datos.hora_inicio?.slice(0, 5) ?? '—'} – ${datos.hora_fin?.slice(0, 5) ?? '—'}`
    : '—'

  if (cargando && !datos) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator style={{ flex: 1 }} color={colors.primario} size="large" />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.titulo}>Mi perfil</Text>

        {/* Cabecera (igual que antes, hasta las estrellas) */}
        <View style={styles.avatarWrap}>
          <TouchableOpacity onPress={handleFoto} disabled={subiendoFoto}>
            {fotoUrl ? (
              <Image source={{ uri: fotoUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPH]}>
                <Text style={styles.avatarLetra}>{inicial}</Text>
              </View>
            )}
            {subiendoFoto && (
              <View style={styles.avatarOverlay}>
                <ActivityIndicator color={colors.fondo} />
              </View>
            )}
            <View style={styles.camaraBtn}>
              <Ionicons name="camera" size={13} color={colors.fondo} />
            </View>
          </TouchableOpacity>
          <Text style={styles.avatarNombre}>{nombre}</Text>
          <Text style={styles.avatarEsp}>{datos?.especialidades?.nombre ?? 'Especialidad no asignada'}</Text>
          {datos?.verificado && (
            <View style={styles.verificadoPill}>
              <Ionicons name="shield-checkmark-outline" size={13} color={colors.primario} />
              <Text style={styles.verificadoPillTexto}>Médico verificado</Text>
            </View>
          )}
          <Estrellas valor={datos?.calificacion_promedio} />
        </View>

        {/* Datos personales (solo lectura + botón a editar) */}
        <View style={styles.seccionTituloWrap}>
          <Ionicons name="person-outline" size={16} color={colors.textoS} />
          <Text style={styles.seccionTitulo}>Datos personales</Text>
        </View>
        <View style={styles.infoBox}>
          <FilaInfo label="Nombre" valor={`${perfil?.nombre ?? '—'} ${perfil?.apellido ?? ''}`} />
          <FilaInfo label="Correo" valor={email} />
          <FilaInfo label="Celular" valor={perfil?.celular ?? '—'} />
          <FilaInfo label="Nacimiento" valor={formatearFechaDisplay(perfil?.fecha_nacimiento)} />
        </View>
        <TouchableOpacity
          style={styles.editarDatosBtn}
          onPress={() => navigation.navigate('EditPersonalData')}
          activeOpacity={0.85}
        >
          <Ionicons name="pencil-outline" size={16} color={colors.primario} />
          <Text style={styles.editarDatosTexto}>Editar datos personales</Text>
        </TouchableOpacity>

        {/* Horario de atención (solo lectura) */}
        <View style={[styles.seccionTituloWrap, { marginTop: 24 }]}>
          <Ionicons name="time-outline" size={16} color={colors.textoS} />
          <Text style={styles.seccionTitulo}>Horario de atención</Text>
        </View>
        <View style={styles.infoBox}>
          <FilaInfo label="Días" valor={datos?.dias_atencion} />
          <FilaInfo label="Horario" valor={horario} />
        </View>

        {/* Consultorio (solo lectura) */}
        {consultorio && (
          <>
            <View style={[styles.seccionTituloWrap, { marginTop: 24 }]}>
              <Ionicons name="business-outline" size={16} color={colors.textoS} />
              <Text style={styles.seccionTitulo}>Consultorio</Text>
            </View>
            <View style={styles.infoBox}>
              <FilaInfo label="Nombre" valor={consultorio.nombre} />
              <FilaInfo label="Dirección" valor={consultorio.direccion ? `${consultorio.direccion}${consultorio.ciudad ? `, ${consultorio.ciudad}` : ''}` : '—'} />
              <FilaInfo label="Teléfono" valor={consultorio.telefono} />
              <FilaInfo label="Precio consulta" valor={consultorio.precio_consulta != null ? `$${consultorio.precio_consulta}` : '—'} />
            </View>
          </>
        )}

        {/* Seguridad */}
        <View style={[styles.seccionTituloWrap, { marginTop: 24 }]}>
          <Ionicons name="shield-checkmark-outline" size={16} color={colors.textoS} />
          <Text style={styles.seccionTitulo}>Seguridad</Text>
        </View>
        <TouchableOpacity style={styles.opcionBtn} onPress={() => navigation.navigate('ChangePassword')}>
          <View style={styles.opcionIzq}>
            <View style={styles.opcionIconWrap}>
              <Ionicons name="lock-closed-outline" size={16} color={colors.primario} />
            </View>
            <Text style={styles.opcionTexto}>Cambiar contraseña</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textoClaro} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnLogout} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color={colors.error} />
          <Text style={styles.btnLogoutTexto}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.textoP, marginBottom: 24 },

  avatarWrap: { alignItems: 'center', gap: 8, marginBottom: 28 },
  avatar: {
    width: 96, height: 96, borderRadius: 48,
    borderWidth: 3, borderColor: colors.borde, overflow: 'hidden',
  },
  avatarPH: { backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center' },
  avatarLetra: { fontSize: 36, fontWeight: '700', color: colors.primario },
  avatarOverlay: {
    position: 'absolute', width: 96, height: 96, borderRadius: 48,
    backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center',
  },
  camaraBtn: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: colors.primario, borderRadius: 16,
    width: 30, height: 30, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: colors.fondo,
  },
  avatarNombre: { fontSize: 18, fontWeight: '700', color: colors.textoP, marginTop: 4 },
  avatarEsp: { fontSize: 14, color: colors.textoS },
  verificadoPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.primarioClaro, paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 20, marginTop: 2,
  },
  verificadoPillTexto: { fontSize: 12, color: colors.primario, fontWeight: '600' },

  seccionTituloWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP },

  infoBox: { borderWidth: 1, borderColor: colors.borde, borderRadius: 12, overflow: 'hidden' },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 14, paddingVertical: 13, gap: 16,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  filaLabel: { fontSize: 14, color: colors.textoS, flexShrink: 0 },
  filaValor: { fontSize: 14, color: colors.textoP, fontWeight: '500', flex: 1, textAlign: 'right' },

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
    backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center',
  },
  opcionTexto: { fontSize: 14, color: colors.textoP, fontWeight: '500' },

  btnLogout: {
    marginTop: 24, height: 52, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.error,
    justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 8,
  },
  btnLogoutTexto: { color: colors.error, fontSize: 16, fontWeight: '600' },
})
