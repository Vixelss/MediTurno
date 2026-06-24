import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { ActivityIndicator, View } from 'react-native'
import { useAuth } from '../context/AuthContext'
import AuthNavigator from './AuthNavigator'
import PatientTabNavigator from './PatientTabNavigator'
import DoctorTabNavigator from './DoctorTabNavigator'
import { colors } from '../constants/colors'

export default function AppNavigator() {
  const { session, perfil, cargando } = useAuth()

  if (cargando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primario} />
      </View>
    )
  }

  return (
    <NavigationContainer>
      {!session
        ? <AuthNavigator />
        : perfil?.rol === 'medico'
          ? <DoctorTabNavigator />
          : <PatientTabNavigator />
      }
    </NavigationContainer>
  )
}
