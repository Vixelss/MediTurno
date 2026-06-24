import React from 'react'
import { View, Image, TouchableOpacity, Text, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'

const logo = require('../../../assets/logo.png')

export default function WelcomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.logoWrap}>
          <Image source={logo} style={styles.logo} resizeMode="contain" />
          <Text style={styles.tagline}>Tu salud, a un turno de distancia</Text>
        </View>

        <View style={styles.botones}>
          <TouchableOpacity style={styles.btnPrimario} onPress={() => navigation.navigate('Login')} activeOpacity={0.85}>
            <Text style={styles.btnPrimarioTexto}>Iniciar sesión</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnSecundario} onPress={() => navigation.navigate('Register')} activeOpacity={0.85}>
            <Text style={styles.btnSecundarioTexto}>Crear cuenta</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  container: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 48 },
  logoWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  logo: { width: 220, height: 220 },
  tagline: { fontSize: 15, color: colors.textoS, textAlign: 'center' },
  botones: { gap: 12 },
  btnPrimario: {
    height: 52, backgroundColor: colors.primario,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  btnPrimarioTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
  btnSecundario: {
    height: 52, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.primario,
    justifyContent: 'center', alignItems: 'center',
  },
  btnSecundarioTexto: { color: colors.primario, fontSize: 16, fontWeight: '600' },
})
