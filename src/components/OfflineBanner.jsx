import React, { useEffect, useRef, useState } from 'react'
import { Animated, Text, StyleSheet, View } from 'react-native'
import NetInfo from '@react-native-community/netinfo'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '../constants/colors'

export default function OfflineBanner() {
  const [offline, setOffline] = useState(false)
  const [visible, setVisible] = useState(false)
  const translateY = useRef(new Animated.Value(-50)).current
  const insets = useSafeAreaInsets()

  useEffect(() => {
    const unsub = NetInfo.addEventListener(state => {
      const isOffline = !state.isConnected || !state.isInternetReachable
      setOffline(isOffline)
      if (isOffline) {
        setVisible(true)
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }).start()
      } else {
        Animated.timing(translateY, { toValue: -50, duration: 300, useNativeDriver: true }).start(() => {
          setVisible(false)
        })
      }
    })
    return unsub
  }, [])

  if (!visible) return null

  return (
    <Animated.View style={[styles.banner, { top: insets.top, transform: [{ translateY }] }]}>
      <Ionicons name={offline ? 'cloud-offline-outline' : 'wifi'} size={14} color="#fff" />
      <Text style={styles.texto}>
        {offline ? 'Sin conexión a Internet' : 'Conexión restaurada'}
      </Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute', left: 0, right: 0, zIndex: 9998,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 8, backgroundColor: '#1E293B',
  },
  texto: { color: '#fff', fontSize: 13, fontWeight: '600' },
})
