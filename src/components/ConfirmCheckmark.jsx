import React, { useEffect, useRef } from 'react'
import { Animated, View, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../constants/colors'

export default function ConfirmCheckmark({ visible, color = colors.exito, size = 64 }) {
  const scale = useRef(new Animated.Value(0)).current
  const opacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 120, friction: 8 }),
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start()
    } else {
      scale.setValue(0)
      opacity.setValue(0)
    }
  }, [visible])

  if (!visible) return null

  const bgSize = size * 1.5

  return (
    <Animated.View style={[styles.wrap, { transform: [{ scale }], opacity }]}>
      <View style={[styles.circle, {
        width: bgSize, height: bgSize, borderRadius: bgSize / 2,
        backgroundColor: color + '18',
      }]}>
        <Ionicons name="checkmark-circle" size={size} color={color} />
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center' },
})
