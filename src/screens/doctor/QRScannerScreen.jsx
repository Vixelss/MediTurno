import React, { useState, useCallback } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { getCitaByIdParaDoctor } from '../../services/doctor.service'

export default function QRScannerScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions()
  const [escaneado, setEscaneado] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  // Al volver al escáner (p. ej. desde "Escanear otro"), reiniciar para poder escanear de nuevo.
  useFocusEffect(useCallback(() => {
    setEscaneado(false)
    setError(null)
    setCargando(false)
  }, []))

  async function onBarcodeScanned({ data }) {
    if (escaneado || cargando) return
    setEscaneado(true)
    setCargando(true)
    setError(null)
    try {
      const cita = await getCitaByIdParaDoctor(data)
      if (!cita) {
        setError('No se encontró una cita con ese código.')
        return
      }
      if (cita.estado !== 'confirmada') {
        setError(`Esta cita ya está en estado: ${cita.estado}`)
        return
      }
      // Mostrar el resultado en una pantalla dedicada (con datos del paciente y acciones).
      navigation.navigate('DoctorCitaDetail', { cita, modo: 'qr' })
    } catch {
      setError('Código QR no válido. Intenta nuevamente.')
    } finally {
      setCargando(false)
    }
  }

  function reiniciar() {
    setEscaneado(false)
    setError(null)
  }

  if (!permission) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primario} size="large" />
        </View>
      </SafeAreaView>
    )
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safe}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.primario} />
        </TouchableOpacity>
        <View style={styles.center}>
          <Ionicons name="camera-outline" size={52} color={colors.textoClaro} />
          <Text style={styles.permisoTexto}>Se necesita acceso a la cámara</Text>
          <TouchableOpacity style={styles.btnPermiso} onPress={requestPermission}>
            <Text style={styles.btnPermisoTexto}>Conceder permiso</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.primario} />
        </TouchableOpacity>
        <View>
          <Text style={styles.titulo}>Escanear QR</Text>
          <Text style={styles.subtitulo}>Apunta al código QR del paciente</Text>
        </View>
      </View>

      <View style={styles.scannerWrap}>
        <CameraView
          style={styles.camera}
          facing="back"
          onBarcodeScanned={!escaneado ? onBarcodeScanned : undefined}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        >
          <View style={styles.overlay}>
            <View style={styles.marco}>
              <View style={[styles.esquina, styles.esquinaTL]} />
              <View style={[styles.esquina, styles.esquinaTR]} />
              <View style={[styles.esquina, styles.esquinaBL]} />
              <View style={[styles.esquina, styles.esquinaBR]} />
              {cargando && (
                <View style={styles.cargandoWrap}>
                  <ActivityIndicator color={colors.fondo} size="large" />
                </View>
              )}
            </View>
            <Text style={styles.scanTexto}>
              {cargando ? 'Buscando cita...' : 'Centra el QR dentro del marco'}
            </Text>
          </View>
        </CameraView>
      </View>

      {/* Error */}
      {error && (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={20} color={colors.error} />
          <Text style={styles.errorTexto}>{error}</Text>
          <TouchableOpacity onPress={reiniciar} style={styles.reintentar}>
            <Text style={styles.reintentarTexto}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  )
}

const MARCO_SIZE = 240

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, backgroundColor: colors.fondo, paddingHorizontal: 24 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14,
    backgroundColor: colors.fondo,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center',
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 13, color: colors.textoS, marginTop: 1 },

  scannerWrap: { flex: 1 },
  camera: { flex: 1 },
  overlay: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    gap: 24,
  },
  marco: {
    width: MARCO_SIZE, height: MARCO_SIZE,
    backgroundColor: 'transparent',
    position: 'relative', justifyContent: 'center', alignItems: 'center',
  },
  esquina: { position: 'absolute', width: 28, height: 28, borderColor: '#fff', borderRadius: 2 },
  esquinaTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 },
  esquinaTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 },
  esquinaBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 },
  esquinaBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 },
  cargandoWrap: { backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 12, padding: 16 },
  scanTexto: { color: '#fff', fontSize: 14, fontWeight: '500' },

  errorCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.fondo, paddingHorizontal: 16, paddingVertical: 14,
    borderTopWidth: 1, borderTopColor: colors.borde,
  },
  errorTexto: { flex: 1, fontSize: 13, color: colors.textoS },
  reintentar: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.error + '15', borderRadius: 8 },
  reintentarTexto: { fontSize: 13, color: colors.error, fontWeight: '600' },

  permisoTexto: { fontSize: 16, color: colors.textoP, textAlign: 'center' },
  btnPermiso: {
    paddingVertical: 12, paddingHorizontal: 24,
    backgroundColor: colors.primario, borderRadius: 10,
  },
  btnPermisoTexto: { color: colors.fondo, fontSize: 15, fontWeight: '600' },

  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet: {
    backgroundColor: colors.fondo, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 20, paddingBottom: 36, paddingTop: 12,
  },
  modalHandle: {
    width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borde,
    alignSelf: 'center', marginBottom: 16,
  },
  detalleCard: { gap: 16 },
  detalleHeader: { alignItems: 'center', gap: 6 },
  checkIcon: {},
  detalleTitulo: { fontSize: 18, fontWeight: '700', color: colors.textoP },
  detalleSubtitulo: { fontSize: 13, color: colors.textoS },
  detalleInfoBox: { borderWidth: 1, borderColor: colors.borde, borderRadius: 12, overflow: 'hidden' },
  detalleRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  detalleLabel: { fontSize: 13, color: colors.textoS, width: 60 },
  detalleValor: { fontSize: 13, color: colors.textoP, fontWeight: '500', flex: 1 },
  btnConfirmar: {
    height: 50, backgroundColor: colors.exito, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8,
  },
  btnConfirmarTexto: { color: colors.fondo, fontSize: 15, fontWeight: '600' },
  btnCancelarDetalle: { alignItems: 'center', paddingVertical: 8 },
  btnCancelarDetalleTexto: { fontSize: 14, color: colors.primario, fontWeight: '600' },
})
