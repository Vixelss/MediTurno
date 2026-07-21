# MediTurno

Aplicación móvil de gestión de citas médicas desarrollada con React Native (Expo) y Supabase. Permite a pacientes buscar médicos, agendar citas, chatear con su doctor y gestionar su historial médico; y a médicos administrar su agenda, disponibilidad, chats y perfil profesional.

> Proyecto universitario — Interacción Humano-Computadora (IHC), Pontificia Universidad Católica del Ecuador, Semestre 7.

---

## Características principales

### Panel del paciente
- **Búsqueda de médicos** con filtros por especialidad, nombre y disponibilidad
- **Agendamiento de citas** en 3 pasos (fecha → datos del paciente → pago simulado)
- **Reagendamiento y cancelación** de citas con registro de motivos
- **Código QR** por cita para confirmar asistencia al consultorio
- **Chat en tiempo real** con el médico vinculado a cada cita (Supabase Realtime)
- **Reseñas y calificaciones** (1–5 estrellas) tras completar una cita
- **Favoritos** — lista de médicos guardados
- **Notificaciones push** con bandeja de avisos in-app
- **Comprobante PDF** exportable con datos de la cita y consultorio
- **Calendario semanal** en el home con la cita del día seleccionado
- **Perfil editable** — foto, datos personales, cambio de contraseña
- **Soporte i18n** — español e inglés, con fechas localizadas

### Panel del médico
- **Agenda del día** con citas confirmadas, completadas y canceladas
- **Disponibilidad mensual** — calendario con estados por día (libre / ocupado / bloqueado)
- **Bloqueo de horarios** individuales o día completo con motivo
- **Escáner QR** — al escanear el código del paciente, la cita se marca automáticamente como completada
- **Detalle de cita** — datos completos del paciente (documento, fecha de nacimiento, celular, foto)
- **Chat con pacientes** — solo lectura en citas completadas o canceladas
- **Perfil profesional** — especialidad, años de experiencia, consultorio (solo lectura), badge de verificado

---

## Stack técnico

| Capa | Tecnología |
|------|-----------|
| Mobile | React Native 0.81 · Expo SDK 54 · JavaScript |
| Navegación | React Navigation v7 (Bottom Tabs + Native Stack) |
| Backend | Supabase — PostgreSQL, Auth, Storage, Realtime |
| Iconos | `@expo/vector-icons` — solo Ionicons |
| Mapas | `react-native-maps` |
| QR generación | `react-native-qrcode-svg` |
| QR escaneo | `expo-camera` |
| PDF | `expo-print` + `expo-sharing` |
| i18n | `react-i18next` + `i18next` (ES / EN) |
| Fechas | `date-fns` |
| Push | `expo-notifications` |

---

## Estructura de navegación

```
AppNavigator
├── AuthStack
│   ├── WelcomeScreen
│   ├── LoginScreen
│   ├── RegisterScreen
│   └── RecoverPasswordScreen
└── MainApp
    ├── PatientTabNavigator     (rol = 'paciente')
    │   ├── HomeStack           Home → SearchDoctors → DoctorProfile → BookAppointment → Payment → ChatConversacion
    │   ├── AppointmentsStack   Appointments → AppointmentDetail → Review / Cancel / Reschedule → ChatConversacion
    │   ├── MessagesStack       Messages → ChatConversacion
    │   ├── NotificationsStack  Notifications
    │   └── ProfileStack        Profile → EditPersonalData / ChangePassword / Favoritos → SearchDoctors
    └── DoctorTabNavigator      (rol = 'medico')
        ├── DoctorHomeStack     DoctorHome → DoctorCitaDetail → QRScanner
        ├── DoctorCitasStack    DoctorAppointments → DoctorCitaDetail → QRScanner
        ├── DoctorDisponibilidad DoctorAvailability
        ├── DoctorChatStack     DoctorChat → ChatConversacion
        └── DoctorProfileStack  DoctorProfileEdit → EditPersonalData → ChangePassword
```

---

## Configuración local

### Requisitos
- Node.js 18+
- Expo CLI (`npm install -g expo`)
- Cuenta y proyecto en [Supabase](https://supabase.com)

### Instalación

```bash
git clone https://github.com/tu-usuario/mediturno.git
cd mediturno
npm install
```

### Variables de entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key
```

### Ejecutar

```bash
# Expo Go (desarrollo rápido)
npx expo start

# Android
npx expo start --android

# iOS
npx expo start --ios
```

---

## Base de datos (Supabase / PostgreSQL)

| Tabla | Descripción |
|-------|-------------|
| `perfiles` | Datos comunes de todos los usuarios (nombre, apellido, celular, foto, rol, documento) |
| `medicos` | Datos profesionales del médico (especialidad, experiencia, calificación, horario de atención) |
| `especialidades` | Catálogo de especialidades médicas |
| `consultorios` | Datos del consultorio de cada médico (dirección, ciudad, coordenadas, precio) |
| `horarios_disponibles` | Slots de atención del médico por fecha y hora |
| `bloqueos_horario` | Bloqueos de horarios o días completos |
| `citas` | Citas agendadas con estado (`confirmada` / `completada` / `cancelada` / `reprogramada`) |
| `cambios_cita` | Registro de cancelaciones y reagendamientos |
| `mensajes` | Mensajes del chat por cita |
| `notificaciones` | Notificaciones in-app por usuario |
| `favoritos` | Médicos guardados por el paciente |
| `calificaciones` | Reseñas del paciente tras completar una cita |

> No se usan triggers de base de datos. Toda la lógica de negocio vive en los servicios JavaScript (`src/services/`).

### Storage buckets
- `Avatars` — fotos de pacientes (público)
- `Perfiles` — fotos de médicos (público)

---

## Estructura del proyecto

```
src/
├── constants/        colors.js, logoBase64.js
├── context/          AuthContext, ToastContext, DialogContext
├── i18n/             index.js, es.js, en.js
├── navigation/       AppNavigator, AuthNavigator, PatientTabNavigator, DoctorTabNavigator
├── screens/
│   ├── auth/         WelcomeScreen, LoginScreen, RegisterScreen, RecoverPasswordScreen
│   ├── patient/      HomeScreen, SearchDoctors, BookAppointment, AppointmentsScreen,
│   │                 AppointmentDetail, ChatConversacion, MessagesScreen, NotificationsScreen,
│   │                 ProfileScreen, FavoritosScreen, ReviewScreen, PaymentScreen, …
│   └── doctor/       DoctorHomeScreen, DoctorAppointmentsScreen, DoctorCitaDetailScreen,
│                     QRScannerScreen, DoctorAvailabilityScreen, DoctorChatScreen,
│                     DoctorProfileEditScreen
├── services/         auth, appointments, doctors, doctor, chat, favorites,
│                     reviews, notifications, push
├── components/       OfflineBanner, ConfirmCheckmark
└── utils/            documentos.js (validaciones EC)
```

---

## Equipo

| Integrante | GitHub |
|------------|--------|
| Alex Vivanco | [@Vixelss](https://github.com/Vixelss) |
| Gabriel Naranjo | — |
| Daniel Carranza | — |
| Jordy Nogales | — |

---

## Licencia

Uso académico — Pontificia Universidad Católica del Ecuador, 2025.
