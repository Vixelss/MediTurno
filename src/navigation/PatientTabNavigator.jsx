import React, { useEffect, useState, useCallback } from 'react'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { getFocusedRouteNameFromRoute } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../constants/colors'
import { useAuth } from '../context/AuthContext'
import { getUnreadCount } from '../services/notifications.service'
import { supabase } from '../services/supabase'

import HomeScreen from '../screens/patient/HomeScreen'
import SearchDoctorsScreen from '../screens/patient/SearchDoctorsScreen'
import DoctorProfileScreen from '../screens/patient/DoctorProfileScreen'
import BookAppointmentScreen from '../screens/patient/BookAppointmentScreen'
import PaymentScreen from '../screens/patient/PaymentScreen'
import AppointmentsScreen from '../screens/patient/AppointmentsScreen'
import AppointmentDetailScreen from '../screens/patient/AppointmentDetailScreen'
import CancelAppointmentScreen from '../screens/patient/CancelAppointmentScreen'
import RescheduleAppointmentScreen from '../screens/patient/RescheduleAppointmentScreen'
import NotificationsScreen from '../screens/patient/NotificationsScreen'
import ProfileScreen from '../screens/patient/ProfileScreen'
import EditPersonalDataScreen from '../screens/patient/EditPersonalDataScreen'
import ChangePasswordScreen from '../screens/patient/ChangePasswordScreen'
import FavoritosScreen from '../screens/patient/FavoritosScreen'
import ReviewScreen from '../screens/patient/ReviewScreen'
import MessagesScreen from '../screens/patient/MessagesScreen'
import ChatConversacionScreen from '../screens/patient/ChatConversacionScreen'

const Tab = createBottomTabNavigator()
const Stack = createNativeStackNavigator()

// Pantallas donde el tab bar debe ocultarse (chat a pantalla completa)
const RUTAS_SIN_TABBAR = ['ChatConversacion', 'MessagesConversacion']

function ocultarTabBar(route) {
  const nombre = getFocusedRouteNameFromRoute(route)
  return RUTAS_SIN_TABBAR.includes(nombre)
}

const BASE_TAB_BAR_STYLE = {
  borderTopColor: colors.borde,
  backgroundColor: colors.fondo,
  paddingBottom: 8,
  paddingTop: 4,
  height: 62,
}

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="SearchDoctors" component={SearchDoctorsScreen} />
      <Stack.Screen name="DoctorProfile" component={DoctorProfileScreen} />
      <Stack.Screen name="BookAppointment" component={BookAppointmentScreen} />
      <Stack.Screen name="Payment" component={PaymentScreen} />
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
      <Stack.Screen name="Review" component={ReviewScreen} />
      <Stack.Screen name="ChatConversacion" component={ChatConversacionScreen} />
    </Stack.Navigator>
  )
}

function MessagesStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Messages" component={MessagesScreen} />
      <Stack.Screen name="MessagesConversacion" component={ChatConversacionScreen} />
    </Stack.Navigator>
  )
}

function ProfileStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EditPersonalData" component={EditPersonalDataScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="Favoritos" component={FavoritosScreen} />
      <Stack.Screen name="SearchDoctors" component={SearchDoctorsScreen} />
      <Stack.Screen name="DoctorProfile" component={DoctorProfileScreen} />
    </Stack.Navigator>
  )
}

export default function PatientTabNavigator() {
  const { session } = useAuth()
  const { t } = useTranslation()
  const [unreadCount, setUnreadCount] = useState(0)

  const fetchUnread = useCallback(async () => {
    if (!session?.user?.id) return
    try {
      const count = await getUnreadCount(session.user.id)
      setUnreadCount(count ?? 0)
    } catch {}
  }, [session])

  useEffect(() => {
    fetchUnread()
    const canal = supabase
      .channel('notif-badge')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'notificaciones',
        filter: `usuario_id=eq.${session?.user?.id}`,
      }, fetchUnread)
      .subscribe()
    return () => { supabase.removeChannel(canal) }
  }, [fetchUnread])

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primario,
        tabBarInactiveTintColor: colors.textoClaro,
        tabBarStyle: ocultarTabBar(route)
          ? { display: 'none' }
          : BASE_TAB_BAR_STYLE,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarIcon: ({ focused, color }) => {
          const iconos = {
            HomeTab:          focused ? 'home'          : 'home-outline',
            AppointmentsTab:  focused ? 'calendar'      : 'calendar-outline',
            MessagesTab:      focused ? 'chatbubbles'   : 'chatbubbles-outline',
            NotificationsTab: focused ? 'notifications' : 'notifications-outline',
            ProfileTab:       focused ? 'person'        : 'person-outline',
          }
          return <Ionicons name={iconos[route.name]} size={22} color={color} />
        },
      })}
    >
      <Tab.Screen name="HomeTab"          component={HomeStack}          options={{ title: t('inicio') }} />
      <Tab.Screen
        name="AppointmentsTab"
        component={AppointmentsStack}
        options={{ title: t('citas') }}
        listeners={({ navigation }) => ({
          // Al tocar la tab Citas, volver siempre a la lista (no quedarse en un detalle).
          tabPress: () => {
            navigation.navigate('AppointmentsTab', { screen: 'Appointments' })
          },
        })}
      />
      <Tab.Screen name="MessagesTab"      component={MessagesStack}       options={{ title: t('mensajes') }} />
      <Tab.Screen
        name="NotificationsTab"
        component={NotificationsScreen}
        options={{
          title: t('avisos'),
          tabBarBadge: unreadCount > 0 ? (unreadCount > 99 ? '99+' : unreadCount) : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.error,
            color: '#fff',
            fontSize: 10,
            fontWeight: '700',
            minWidth: 16,
            height: 16,
            borderRadius: 8,
          },
        }}
        listeners={{ tabPress: () => setUnreadCount(0) }}
      />
      <Tab.Screen name="ProfileTab"       component={ProfileStack}        options={{ title: t('perfil') }} />
    </Tab.Navigator>
  )
}
