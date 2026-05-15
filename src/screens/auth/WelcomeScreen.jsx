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
        </View>

        <View style={styles.botones}>
          <TouchableOpacity style={styles.btnPrimario} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.btnPrimarioTexto}>Iniciar sesión</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnSecundario} onPress={() => navigation.navigate('Register')}>
            <Text style={styles.btnSecundarioTexto}>Registrarse</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  container: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 48 },
  logoWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  logo: { width: 220, height: 220 },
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
