import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react'
import {
  Modal, View, Text, TouchableOpacity, StyleSheet, Animated, Easing,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../constants/colors'

const DialogContext = createContext(null)

// Estilos por tipo: definen el ícono y color del encabezado del diálogo.
const TIPOS = {
  info:        { icono: 'information-circle', color: colors.primario },
  exito:       { icono: 'checkmark-circle',   color: colors.exito },
  error:       { icono: 'alert-circle',       color: colors.error },
  advertencia: { icono: 'warning',            color: colors.advertencia },
  pregunta:    { icono: 'help-circle',        color: colors.primario },
}

function DialogView({ config, onClose }) {
  const { titulo, mensaje, tipo = 'info', botones } = config
  const t = TIPOS[tipo] ?? TIPOS.info
  const scale = useRef(new Animated.Value(0.9)).current
  const opacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.parallel([
      Animated.timing(scale, { toValue: 1, duration: 180, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
    ]).start()
  }, [])

  function press(boton) {
    onClose()
    boton?.onPress?.()
  }

  const lista = botones && botones.length ? botones : [{ text: 'OK', style: 'default' }]
  // Disposición: 2 botones cortos van en fila; más de 2 o textos largos van apilados.
  const enFila = lista.length === 2

  return (
    <View style={styles.overlay}>
      <Animated.View style={[styles.backdrop, { opacity }]} />
      <Animated.View style={[styles.card, { opacity, transform: [{ scale }] }]}>
        <View style={[styles.iconoWrap, { backgroundColor: t.color + '18' }]}>
          <Ionicons name={t.icono} size={28} color={t.color} />
        </View>
        {!!titulo && <Text style={styles.titulo}>{titulo}</Text>}
        {!!mensaje && <Text style={styles.mensaje}>{mensaje}</Text>}

        <View style={[styles.botones, enFila ? styles.botonesFila : styles.botonesCol]}>
          {lista.map((b, i) => {
            const destructivo = b.style === 'destructive'
            const cancelar = b.style === 'cancel'
            const estiloBtn = destructivo
              ? styles.btnDestructivo
              : cancelar
                ? styles.btnCancelar
                : styles.btnPrimario
            const estiloTxt = destructivo
              ? styles.txtDestructivo
              : cancelar
                ? styles.txtCancelar
                : styles.txtPrimario
            return (
              <TouchableOpacity
                key={i}
                style={[styles.btn, estiloBtn, enFila && { flex: 1 }]}
                onPress={() => press(b)}
                activeOpacity={0.85}
              >
                <Text style={[styles.btnTexto, estiloTxt]} numberOfLines={1}>{b.text}</Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </Animated.View>
    </View>
  )
}

export function DialogProvider({ children }) {
  const [config, setConfig] = useState(null)
  const resolverRef = useRef(null)

  const close = useCallback(() => setConfig(null), [])

  // API estilo Alert.alert: showDialog({ titulo, mensaje, tipo, botones })
  const showDialog = useCallback((cfg) => {
    setConfig(cfg)
  }, [])

  // Atajos cómodos.
  const alert = useCallback((titulo, mensaje, tipo = 'info', textoBoton = 'OK') => {
    setConfig({ titulo, mensaje, tipo, botones: [{ text: textoBoton, style: 'default' }] })
  }, [])

  const confirm = useCallback(({ titulo, mensaje, tipo = 'pregunta', textoConfirmar = 'OK', textoCancelar = 'Cancelar', destructivo = false, onConfirm }) => {
    setConfig({
      titulo, mensaje, tipo,
      botones: [
        { text: textoCancelar, style: 'cancel' },
        { text: textoConfirmar, style: destructivo ? 'destructive' : 'default', onPress: onConfirm },
      ],
    })
  }, [])

  return (
    <DialogContext.Provider value={{ showDialog, alert, confirm }}>
      {children}
      <Modal visible={!!config} transparent statusBarTranslucent animationType="fade" onRequestClose={close}>
        {config && <DialogView config={config} onClose={close} />}
      </Modal>
    </DialogContext.Provider>
  )
}

export function useDialog() {
  const ctx = useContext(DialogContext)
  if (!ctx) throw new Error('useDialog debe usarse dentro de DialogProvider')
  return ctx
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.55)' },
  card: {
    width: '100%', maxWidth: 360, backgroundColor: colors.fondo,
    borderRadius: 20, padding: 24, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18, shadowRadius: 24, elevation: 12,
  },
  iconoWrap: {
    width: 56, height: 56, borderRadius: 28,
    justifyContent: 'center', alignItems: 'center', marginBottom: 14,
  },
  titulo: { fontSize: 18, fontWeight: '700', color: colors.textoP, textAlign: 'center', marginBottom: 6 },
  mensaje: { fontSize: 14, color: colors.textoS, textAlign: 'center', lineHeight: 20, marginBottom: 22 },
  botones: { width: '100%', gap: 10 },
  botonesFila: { flexDirection: 'row' },
  botonesCol: { flexDirection: 'column' },
  btn: {
    height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 16,
  },
  btnPrimario: { backgroundColor: colors.primario },
  btnCancelar: { backgroundColor: colors.fondoGris, borderWidth: 1, borderColor: colors.borde },
  btnDestructivo: { backgroundColor: colors.error },
  btnTexto: { fontSize: 15, fontWeight: '600' },
  txtPrimario: { color: colors.fondo },
  txtCancelar: { color: colors.textoS },
  txtDestructivo: { color: colors.fondo },
})
