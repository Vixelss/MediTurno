import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'

export default function HomeScreen({ navigation }) {
  const { perfil } = useAuth()

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.saludo}>
          Bienvenido/a de vuelta, {perfil?.nombre ?? 'Usuario'}
        </Text>
        <Text style={styles.sub}>¿Qué necesitas hoy?</Text>

        <TouchableOpacity
          style={styles.btnBuscar}
          onPress={() => navigation.navigate('SearchDoctors')}
        >
          <Text style={styles.btnBuscarTexto}>Buscar médicos</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  saludo: { fontSize: 22, fontWeight: '700', color: colors.textoP, marginBottom: 4, textAlign: 'center' },
  sub: { fontSize: 15, color: colors.textoS, marginBottom: 40 },
  btnBuscar: {
    width: '100%', height: 52, backgroundColor: colors.primario,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  btnBuscarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
