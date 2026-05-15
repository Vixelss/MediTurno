import React from 'react'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../constants/colors'

import SearchDoctorsScreen from '../screens/patient/SearchDoctorsScreen'
import DoctorProfileScreen from '../screens/patient/DoctorProfileScreen'
import BookAppointmentScreen from '../screens/patient/BookAppointmentScreen'
import AppointmentsScreen from '../screens/patient/AppointmentsScreen'
import AppointmentDetailScreen from '../screens/patient/AppointmentDetailScreen'
import CancelAppointmentScreen from '../screens/patient/CancelAppointmentScreen'
import RescheduleAppointmentScreen from '../screens/patient/RescheduleAppointmentScreen'
import NotificationsScreen from '../screens/patient/NotificationsScreen'
import ProfileScreen from '../screens/patient/ProfileScreen'
import ChangePasswordScreen from '../screens/patient/ChangePasswordScreen'

const Tab = createBottomTabNavigator()
const Stack = createNativeStackNavigator()

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SearchDoctors" component={SearchDoctorsScreen} />
      <Stack.Screen name="DoctorProfile" component={DoctorProfileScreen} />
      <Stack.Screen name="BookAppointment" component={BookAppointmentScreen} />
    </Stack.Navigator>
  )
}

function ProfileStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </Stack.Navigator>
  )
}

function AppointmentsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Appointments" component={AppointmentsScreen} />
      <Stack.Screen name="AppointmentDetail" component={AppointmentDetailScreen} />
      <Stack.Screen name="CancelAppointment" component={CancelAppointmentScreen} />
      <Stack.Screen name="RescheduleAppointment" component={RescheduleAppointmentScreen} />
    </Stack.Navigator>
  )
}

export default function PatientTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primario,
        tabBarInactiveTintColor: colors.textoClaro,
        tabBarStyle: {
          borderTopColor: colors.borde,
          backgroundColor: colors.fondo,
          paddingBottom: 4,
          height: 58,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const iconos = {
            HomeTab:          focused ? 'home'          : 'home-outline',
            AppointmentsTab:  focused ? 'calendar'      : 'calendar-outline',
            NotificationsTab: focused ? 'notifications' : 'notifications-outline',
            ProfileTab:       focused ? 'person'        : 'person-outline',
          }
          return <Ionicons name={iconos[route.name]} size={size} color={color} />
        },
      })}
    >
      <Tab.Screen name="HomeTab"          component={HomeStack}          options={{ title: 'Inicio' }} />
      <Tab.Screen name="AppointmentsTab"  component={AppointmentsStack}  options={{ title: 'Citas' }} />
      <Tab.Screen name="NotificationsTab" component={NotificationsScreen} options={{ title: 'Notificaciones' }} />
      <Tab.Screen name="ProfileTab"       component={ProfileStack}        options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  )
}
