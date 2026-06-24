import React from 'react'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../constants/colors'

import DoctorHomeScreen from '../screens/doctor/DoctorHomeScreen'
import DoctorAppointmentsScreen from '../screens/doctor/DoctorAppointmentsScreen'
import DoctorCitaDetailScreen from '../screens/doctor/DoctorCitaDetailScreen'
import QRScannerScreen from '../screens/doctor/QRScannerScreen'
import DoctorAvailabilityScreen from '../screens/doctor/DoctorAvailabilityScreen'
import DoctorChatScreen from '../screens/doctor/DoctorChatScreen'
import DoctorProfileEditScreen from '../screens/doctor/DoctorProfileEditScreen'
import EditPersonalDataScreen from '../screens/patient/EditPersonalDataScreen'
import ChangePasswordScreen from '../screens/patient/ChangePasswordScreen'
import ChatConversacionScreen from '../screens/patient/ChatConversacionScreen'

const Tab = createBottomTabNavigator()
const Stack = createNativeStackNavigator()

function DoctorHomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DoctorHome" component={DoctorHomeScreen} />
      <Stack.Screen name="DoctorAppointments" component={DoctorAppointmentsScreen} />
      <Stack.Screen name="DoctorCitaDetail" component={DoctorCitaDetailScreen} />
      <Stack.Screen name="QRScanner" component={QRScannerScreen} />
      <Stack.Screen name="DoctorAvailability" component={DoctorAvailabilityScreen} />
    </Stack.Navigator>
  )
}

function DoctorCitasStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DoctorAppointments" component={DoctorAppointmentsScreen} />
      <Stack.Screen name="DoctorCitaDetail" component={DoctorCitaDetailScreen} />
      <Stack.Screen name="QRScanner" component={QRScannerScreen} />
    </Stack.Navigator>
  )
}

function DoctorChatStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DoctorChat" component={DoctorChatScreen} />
      <Stack.Screen name="DoctorChatConversacion" component={ChatConversacionScreen} />
    </Stack.Navigator>
  )
}

function DoctorProfileStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DoctorProfile" component={DoctorProfileEditScreen} />
      <Stack.Screen name="EditPersonalData" component={EditPersonalDataScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </Stack.Navigator>
  )
}

export default function DoctorTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primario,
        tabBarInactiveTintColor: colors.textoClaro,
        tabBarStyle: {
          borderTopColor: colors.borde,
          backgroundColor: colors.fondo,
          paddingBottom: 8,
          paddingTop: 4,
          height: 62,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarIcon: ({ focused, color }) => {
          const iconos = {
            DoctorHomeTab:         focused ? 'home'                  : 'home-outline',
            DoctorCitasTab:        focused ? 'calendar'              : 'calendar-outline',
            DoctorDisponibilidad:  focused ? 'time'                  : 'time-outline',
            DoctorChatTab:         focused ? 'chatbubbles'           : 'chatbubbles-outline',
            DoctorProfileTab:      focused ? 'person-circle'         : 'person-circle-outline',
          }
          return <Ionicons name={iconos[route.name]} size={22} color={color} />
        },
      })}
    >
      <Tab.Screen name="DoctorHomeTab"        component={DoctorHomeStack}        options={{ title: 'Inicio' }} />
      <Tab.Screen name="DoctorCitasTab"       component={DoctorCitasStack}        options={{ title: 'Citas' }} />
      <Tab.Screen name="DoctorDisponibilidad" component={DoctorAvailabilityScreen} options={{ title: 'Horario' }} />
      <Tab.Screen name="DoctorChatTab"        component={DoctorChatStack}          options={{ title: 'Chat' }} />
      <Tab.Screen name="DoctorProfileTab"     component={DoctorProfileStack}       options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  )
}
