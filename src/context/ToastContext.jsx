import React, { createContext, useContext, useRef, useState, useCallback } from 'react'
import {
  Animated, Text, View, StyleSheet, TouchableOpacity,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '../constants/colors'

const ToastContext = createContext(null)

const TIPOS = {
  exito:      { color: colors.exito,      icono: 'checkmark-circle',    fondo: '#ECFDF5' },
  error:      { color: colors.error,      icono: 'close-circle',        fondo: '#FEF2F2' },
  advertencia:{ color: colors.advertencia,icono: 'warning',             fondo: '#FFFBEB' },
  info:       { color: colors.primario,   icono: 'information-circle',  fondo: colors.primarioClaro },
}

function ToastItem({ item, onDismiss }) {
  const tipo = TIPOS[item.tipo] ?? TIPOS.info
  const translateY = useRef(new Animated.Value(-80)).current
  const opacity = useRef(new Animated.Value(0)).current

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start()

    const timer = setTimeout(() => salir(), item.duracion ?? 3500)
    return () => clearTimeout(timer)
  }, [])

  function salir() {
    Animated.parallel([
      Animated.timing(translateY, { toValue: -80, duration: 250, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(onDismiss)
  }

  return (
    <Animated.View style={[styles.toast, { backgroundColor: tipo.fondo, borderLeftColor: tipo.color, transform: [{ translateY }], opacity }]}>
      <Ionicons name={tipo.icono} size={20} color={tipo.color} />
      <Text style={[styles.toastTexto, { color: colors.textoP }]} numberOfLines={3}>
        {item.mensaje}
      </Text>
      <TouchableOpacity onPress={salir} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Ionicons name="close" size={16} color={colors.textoClaro} />
      </TouchableOpacity>
    </Animated.View>
  )
}

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const insets = useSafeAreaInsets()

  const showToast = useCallback((mensaje, tipo = 'info', duracion = 3500) => {
    const id = Date.now().toString()
    setItems(prev => [...prev.slice(-2), { id, mensaje, tipo, duracion }])
  }, [])

  function dismiss(id) {
    setItems(prev => prev.filter(i => i.id !== id))
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <View style={[styles.contenedor, { top: insets.top + 8 }]} pointerEvents="box-none">
        {items.map(item => (
          <ToastItem key={item.id} item={item} onDismiss={() => dismiss(item.id)} />
        ))}
      </View>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider')
  return ctx
}

const styles = StyleSheet.create({
  contenedor: {
    position: 'absolute', left: 16, right: 16, zIndex: 9999,
    gap: 8, pointerEvents: 'box-none',
  },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 12, paddingHorizontal: 14,
    borderRadius: 12, borderLeftWidth: 4,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 12, elevation: 8,
  },
  toastTexto: { flex: 1, fontSize: 14, fontWeight: '500', lineHeight: 20 },
})
