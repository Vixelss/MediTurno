import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator,
  KeyboardAvoidingView, Platform, Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import DateTimePicker from '@react-native-community/datetimepicker'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../services/supabase'
import { useDialog } from '../../context/DialogContext'
import { validarCelularEC, fechaMaximaNacimiento, esMayorDeEdad } from '../../utils/documentos'

const MAX_FECHA_NAC = fechaMaximaNacimiento(18)

function formatearFechaDisplay(isoDate) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

export default function EditPersonalDataScreen({ navigation }) {
  const { perfil, session, refreshPerfil } = useAuth()
  const { t } = useTranslation()
  const dialog = useDialog()

  const [nombre, setNombre] = useState(perfil?.nombre ?? '')
  const [apellido, setApellido] = useState(perfil?.apellido ?? '')
  const [celular, setCelular] = useState(perfil?.celular ?? '')
  const [fechaNac, setFechaNac] = useState(
    perfil?.fecha_nacimiento ? formatearFechaDisplay(perfil.fecha_nacimiento) : ''
  )
  const [guardando, setGuardando] = useState(false)
  const [mostrarPicker, setMostrarPicker] = useState(false)
  const [fechaDate, setFechaDate] = useState(() => {
    if (perfil?.fecha_nacimiento) {
      const [y, m, d] = perfil.fecha_nacimiento.split('-')
      return new Date(Number(y), Number(m) - 1, Number(d))
    }
    return new Date(2000, 0, 1)
  })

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
      dialog.alert(t('campos_requeridos'), t('completa_nombre_apellido'), 'error')
      return
    }
    if (celular.trim() && !validarCelularEC(celular)) {
      dialog.alert(t('celular_invalido'), t('celular_invalido_msg'), 'error')
      return
    }
    if (fechaNac && fechaNac.length < 10) {
      dialog.alert(t('fecha_invalida'), 'Ingresa la fecha completa (DD/MM/AAAA)', 'error')
      return
    }
    let fechaISO = null
    if (fechaNac && fechaNac.length === 10) {
      const partes = fechaNac.split('/')
      fechaISO = `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`
      if (!esMayorDeEdad(fechaISO, 18)) {
        dialog.alert(t('edad_minima'), t('edad_minima_msg'), 'error')
        return
      }
    }
    setGuardando(true)
    try {
      const updates = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        celular: celular.trim() || null,
      }
      if (fechaISO) updates.fecha_nacimiento = fechaISO
      const { error } = await supabase
        .from('perfiles')
        .update(updates)
        .eq('id', session.user.id)
      if (error) throw error
      await refreshPerfil()
      dialog.alert(t('perfil_actualizado'), '', 'exito')
      navigation.goBack()
    } catch (e) {
      dialog.alert('Error', e.message, 'error')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>

          <Text style={styles.titulo}>{t('editar_datos_personales')}</Text>

          <Text style={styles.label}>{t('nombre_label')}</Text>
          <TextInput
            style={styles.input}
            value={nombre}
            onChangeText={setNombre}
            autoCapitalize="words"
            placeholderTextColor={colors.textoClaro}
          />

          <Text style={styles.label}>{t('apellido_label')}</Text>
          <TextInput
            style={styles.input}
            value={apellido}
            onChangeText={setApellido}
            autoCapitalize="words"
            placeholderTextColor={colors.textoClaro}
          />

          <Text style={styles.label}>{t('celular_label')}</Text>
          <TextInput
            style={styles.input}
            value={celular}
            onChangeText={setCelular}
            keyboardType="phone-pad"
            maxLength={10}
            placeholder="0991234567"
            placeholderTextColor={colors.textoClaro}
          />

          <Text style={styles.label}>{t('fecha_nac_label')}</Text>
          <TouchableOpacity style={styles.inputSelector} onPress={() => setMostrarPicker(true)}>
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
              maximumDate={MAX_FECHA_NAC}
            />
          )}
          {mostrarPicker && Platform.OS === 'ios' && (
            <Modal transparent animationType="slide">
              <View style={styles.datePickerOverlay}>
                <View style={styles.modalContent}>
                  <TouchableOpacity onPress={() => setMostrarPicker(false)} style={styles.modalListo}>
                    <Text style={styles.modalListoTexto}>Listo</Text>
                  </TouchableOpacity>
                  <DateTimePicker
                    value={fechaDate}
                    mode="date"
                    display="spinner"
                    onChange={onChangeFecha}
                    maximumDate={MAX_FECHA_NAC}
                    locale="es"
                  />
                </View>
              </View>
            </Modal>
          )}

          <TouchableOpacity
            style={[styles.btnGuardar, guardando && styles.btnDeshabilitado]}
            onPress={guardarPerfil}
            disabled={guardando}
          >
            {guardando
              ? <ActivityIndicator color={colors.fondo} size="small" />
              : <Text style={styles.btnGuardarTexto}>{t('guardar')}</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },

  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginBottom: 20 },

  label: { fontSize: 14, fontWeight: '500', color: colors.textoP, marginBottom: 6, marginTop: 12 },
  input: {
    height: 50, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 10, paddingHorizontal: 14,
    fontSize: 15, color: colors.textoP,
  },
  inputSelector: {
    height: 50, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 10, paddingHorizontal: 14,
    justifyContent: 'center', backgroundColor: colors.fondo,
  },
  selectorTexto: { fontSize: 15, color: colors.textoP },
  selectorPlaceholder: { fontSize: 15, color: colors.textoClaro },
  datePickerOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalContent: {
    backgroundColor: colors.fondo,
    borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 32,
  },
  modalListo: { alignItems: 'flex-end', padding: 16 },
  modalListoTexto: { fontSize: 16, color: colors.primario, fontWeight: '600' },

  btnGuardar: {
    marginTop: 28, height: 52, borderRadius: 12,
    backgroundColor: colors.primario,
    justifyContent: 'center', alignItems: 'center',
  },
  btnGuardarTexto: { fontSize: 16, color: colors.fondo, fontWeight: '600' },
  btnDeshabilitado: { opacity: 0.6 },
})
