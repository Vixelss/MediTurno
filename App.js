import 'react-native-gesture-handler'
import React, { useEffect } from 'react'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider } from './src/context/AuthContext'
import { ToastProvider } from './src/context/ToastContext'
import { DialogProvider } from './src/context/DialogContext'
import AppNavigator from './src/navigation/AppNavigator'
import OfflineBanner from './src/components/OfflineBanner'
import './src/i18n'
import { loadLanguage } from './src/i18n'

export default function App() {
  useEffect(() => {
    loadLanguage()
  }, [])

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
          <DialogProvider>
            <StatusBar style="auto" />
            <AppNavigator />
            <OfflineBanner />
          </DialogProvider>
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  )
}
