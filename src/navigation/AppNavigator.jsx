import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { ActivityIndicator, View } from 'react-native'
import { useAuth } from '../context/AuthContext'
import AuthNavigator from './AuthNavigator'
import PatientTabNavigator from './PatientTabNavigator'
import { colors } from '../constants/colors'

export default function AppNavigator() {
  const { session, cargando } = useAuth()

  if (cargando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primario} />
      </View>
    )
  }

  return (
    <NavigationContainer>
      {session ? <PatientTabNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  )
}
