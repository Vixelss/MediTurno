import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, Image,
  StyleSheet, ScrollView, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import DateTimePicker from '@react-native-community/datetimepicker'
import * as ImagePicker from 'expo-image-picker'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../services/supabase'
import { logout } from '../../services/auth.service'

export default function ProfileScreen({ navigation }) {
  const { perfil, session, refreshPerfil } = useAuth()
  const [editando, setEditando] = useState(false)
  const [nombre, setNombre] = useState(perfil?.nombre ?? '')
  const [apellido, setApellido] = useState(perfil?.apellido ?? '')
  const [celular, setCelular] = useState(perfil?.celular ?? '')
  const [fechaNac, setFechaNac] = useState(
    perfil?.fecha_nacimiento ? formatearFechaDisplay(perfil.fecha_nacimiento) : ''
  )
  const [guardando, setGuardando] = useState(false)
  const [subiendoFoto, setSubiendoFoto] = useState(false)
  const [fotoUrl, setFotoUrl] = useState(perfil?.foto_url ?? null)
  const [mostrarPicker, setMostrarPicker] = useState(false)
  const [fechaDate, setFechaDate] = useState(() => {
    if (perfil?.fecha_nacimiento) {
      const [y, m, d] = perfil.fecha_nacimiento.split('-')
      return new Date(Number(y), Number(m) - 1, Number(d))
    }
    return new Date(2000, 0, 1)
  })

  function formatearFechaDisplay(isoDate) {
    if (!isoDate) return ''
    const [y, m, d] = isoDate.split('-')
    return `${d}/${m}/${y}`
  }

  function onChangeFecha(event, selectedDate) {
    if (Platform.OS === 'android') {
      setMostrarPicker(false)
      if (event.type === 'dismissed') return
    }
    if (selectedDate) {
      setFechaDate(selectedDate)
      const d = String(selectedDate.getDate()).padStart(2, '0')
      const m = String(selectedDate.getMonth() + 1).padStart(2, '0')
      const y = selectedDate.getFullYear()
      setFechaNac(`${d}/${m}/${y}`)
    }
  }

  async function guardarPerfil() {
    if (!nombre.trim() || !apellido.trim()) {
      Alert.alert('Completa nombre y apellido')
      return
    }
    if (fechaNac && fechaNac.length < 10) {
      Alert.alert('Fecha inválida', 'Ingresa la fecha completa (DD/MM/AAAA)')
      return
    }
    setGuardando(true)
    try {
      const updates = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        celular: celular.trim() || null,
      }
      if (fechaNac && fechaNac.length === 10) {
        const partes = fechaNac.split('/')
        updates.fecha_nacimiento = `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`
      }
      const { error } = await supabase
        .from('perfiles')
        .update(updates)
        .eq('id', session.user.id)
      if (error) throw error
      await refreshPerfil()
      Alert.alert('Perfil actualizado')
      setEditando(false)
    } catch (e) {
      Alert.alert('Error', e.message)
    } finally {
      setGuardando(false)
    }
  }

  async function handleFoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Necesitas permitir acceso a la galería.')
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
      const ext = uri.split('.').pop()?.split('?')[0] || 'jpg'
      const path = `avatars/${session.user.id}.jpg`

      const formData = new FormData()
      formData.append('file', {
        uri,
        type: 'image/jpeg',
        name: 'avatar.jpg',
      })

      const { error: uploadError } = await supabase.storage
        .from('Avatars')
        .upload(path, formData, { contentType: 'image/jpeg', upsert: true })
      if (uploadError) throw uploadError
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
      Alert.alert('Error al subir foto', e.message)
    } finally {
      setSubiendoFoto(false)
    }
  }

  async function handleLogout() {
    Alert.alert('Cerrar sesión', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: () => logout().catch(() => {}) },
    ])
  }

  const email = session?.user?.email ?? '—'
  const celularMostrar = perfil?.celular ?? '—'
  const fechaMostrar = perfil?.fecha_nacimiento
    ? formatearFechaDisplay(perfil.fecha_nacimiento)
    : '—'
  const inicial = (perfil?.nombre ?? 'U')[0].toUpperCase()

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={styles.titulo}>Mi perfil</Text>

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
              <Text style={styles.camaraIcono}>📷</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.nombreCompleto}>{perfil?.nombre ?? ''} {perfil?.apellido ?? ''}</Text>
          <Text style={styles.emailTexto}>{email}</Text>
        </View>

        <View style={styles.seccion}>
          <View style={styles.seccionHeader}>
            <Text style={styles.seccionTitulo}>Datos personales</Text>
            {!editando && (
              <TouchableOpacity onPress={() => setEditando(true)}>
                <Text style={styles.editarLink}>Editar</Text>
              </TouchableOpacity>
            )}
          </View>

          {editando ? (
            <>
              <Text style={styles.label}>Nombre</Text>
              <TextInput
                style={styles.input}
                value={nombre}
                onChangeText={setNombre}
                autoCapitalize="words"
                placeholderTextColor={colors.textoClaro}
              />
              <Text style={styles.label}>Apellido</Text>
              <TextInput
                style={styles.input}
                value={apellido}
                onChangeText={setApellido}
                autoCapitalize="words"
                placeholderTextColor={colors.textoClaro}
              />
              <Text style={styles.label}>Celular</Text>
              <TextInput
                style={styles.input}
                value={celular}
                onChangeText={setCelular}
                keyboardType="phone-pad"
                placeholder="0991234567"
                placeholderTextColor={colors.textoClaro}
              />
              <Text style={styles.label}>Fecha de nacimiento</Text>
              <TouchableOpacity
                style={styles.inputSelector}
                onPress={() => setMostrarPicker(true)}
              >
                <Text style={fechaNac ? styles.selectorTexto : styles.selectorPlaceholder}>
                  {fechaNac || 'DD/MM/AAAA'}
                </Text>
              </TouchableOpacity>
              {mostrarPicker && Platform.OS === 'android' && (
                <DateTimePicker
                  value={fechaDate}
                  mode="date"
                  display="spinner"
                  onChange={onChangeFecha}
                  maximumDate={new Date()}
                />
              )}
              {mostrarPicker && Platform.OS === 'ios' && (
                <Modal transparent animationType="slide">
                  <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                      <TouchableOpacity onPress={() => setMostrarPicker(false)} style={styles.modalListo}>
                        <Text style={styles.modalListoTexto}>Listo</Text>
                      </TouchableOpacity>
                      <DateTimePicker
                        value={fechaDate}
                        mode="date"
                        display="spinner"
                        onChange={onChangeFecha}
                        maximumDate={new Date()}
                        locale="es"
                      />
                    </View>
                  </View>
                </Modal>
              )}
              <View style={styles.botonesEditar}>
                <TouchableOpacity
                  style={styles.btnCancelar}
                  onPress={() => {
                    setNombre(perfil?.nombre ?? '')
                    setApellido(perfil?.apellido ?? '')
                    setCelular(perfil?.celular ?? '')
                    setFechaNac(perfil?.fecha_nacimiento ? formatearFechaDisplay(perfil.fecha_nacimiento) : '')
                    setEditando(false)
                  }}
                >
                  <Text style={styles.btnCancelarTexto}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btnGuardar, guardando && styles.btnDeshabilitado]}
                  onPress={guardarPerfil}
                  disabled={guardando}
                >
                  {guardando
                    ? <ActivityIndicator color={colors.fondo} size="small" />
                    : <Text style={styles.btnGuardarTexto}>Guardar</Text>
                  }
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={styles.infoBox}>
              <FilaInfo label="Nombre" valor={`${perfil?.nombre ?? '—'} ${perfil?.apellido ?? ''}`} />
              <FilaInfo label="Celular" valor={celularMostrar} />
              <FilaInfo label="Nacimiento" valor={fechaMostrar} />
            </View>
          )}
        </View>

        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Seguridad</Text>
          <TouchableOpacity style={styles.opcionBtn} onPress={() => navigation.navigate('ChangePassword')}>
            <Text style={styles.opcionTexto}>Cambiar contraseña</Text>
            <Text style={styles.opcionFlecha}>›</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.btnLogout} onPress={handleLogout}>
          <Text style={styles.btnLogoutTexto}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>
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
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP, paddingTop: 16, marginBottom: 20 },
  avatarWrap: { alignItems: 'center', gap: 6, marginBottom: 28 },
  avatarImg: { width: 80, height: 80, borderRadius: 40 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarLetra: { fontSize: 32, fontWeight: '700', color: colors.primario },
  avatarOverlay: {
    position: 'absolute', width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center',
  },
  camaraBtn: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: colors.primario, borderRadius: 12,
    width: 24, height: 24, justifyContent: 'center', alignItems: 'center',
  },
  camaraIcono: { fontSize: 12 },
  nombreCompleto: { fontSize: 18, fontWeight: '700', color: colors.textoP },
  emailTexto: { fontSize: 13, color: colors.textoS },
  seccion: { marginBottom: 24 },
  seccionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP },
  editarLink: { fontSize: 14, color: colors.primario, fontWeight: '600' },
  infoBox: { borderWidth: 1, borderColor: colors.borde, borderRadius: 8, overflow: 'hidden' },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  filaLabel: { fontSize: 14, color: colors.textoS },
  filaValor: { fontSize: 14, color: colors.textoP, fontWeight: '500' },
  label: { fontSize: 14, fontWeight: '500', color: colors.textoP, marginBottom: 6, marginTop: 12 },
  input: {
    height: 48, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 8, paddingHorizontal: 14,
    fontSize: 15, color: colors.textoP,
  },
  inputSelector: {
    height: 48, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 8, paddingHorizontal: 14,
    justifyContent: 'center', backgroundColor: colors.fondo,
  },
  selectorTexto: { fontSize: 15, color: colors.textoP },
  selectorPlaceholder: { fontSize: 15, color: colors.textoClaro },
  modalOverlay: {
    flex: 1, justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalContent: {
    backgroundColor: colors.fondo,
    borderTopLeftRadius: 16, borderTopRightRadius: 16,
    paddingBottom: 32,
  },
  modalListo: { alignItems: 'flex-end', padding: 16 },
  modalListoTexto: { fontSize: 16, color: colors.primario, fontWeight: '600' },
  botonesEditar: { flexDirection: 'row', gap: 10, marginTop: 16 },
  btnCancelar: {
    flex: 1, height: 44, borderRadius: 8,
    borderWidth: 1, borderColor: colors.borde,
    justifyContent: 'center', alignItems: 'center',
  },
  btnCancelarTexto: { fontSize: 14, color: colors.textoS, fontWeight: '500' },
  btnGuardar: {
    flex: 1, height: 44, borderRadius: 8,
    backgroundColor: colors.primario,
    justifyContent: 'center', alignItems: 'center',
  },
  btnGuardarTexto: { fontSize: 14, color: colors.fondo, fontWeight: '600' },
  btnDeshabilitado: { opacity: 0.6 },
  opcionBtn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 14, borderWidth: 1, borderColor: colors.borde, borderRadius: 8,
  },
  opcionTexto: { fontSize: 14, color: colors.textoP },
  opcionFlecha: { fontSize: 20, color: colors.textoClaro },
  btnLogout: {
    marginTop: 8, height: 52, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.error,
    justifyContent: 'center', alignItems: 'center',
  },
  btnLogoutTexto: { color: colors.error, fontSize: 16, fontWeight: '600' },
})