# MediTurno — Prototipo Avance 2
Aplicación móvil de gestión de citas médicas construida con React Native + Expo SDK 54 y Supabase como backend.

---

## Stack técnico
| Capa | Tecnología |
|------|-----------|
| Mobile | React Native (Expo SDK 54, JavaScript) |
| Navegación | React Navigation v6 (Bottom Tabs + Native Stack) |
| Backend | Supabase (PostgreSQL, Auth, Storage, Realtime) |
| Iconos | `@expo/vector-icons` — Ionicons |
| Mapas | `react-native-maps` (MapView + Marker) |
| QR generación | `react-native-qrcode-svg` |
| QR escaneo | `expo-camera` (CameraView + useCameraPermissions) |
| PDF | `expo-print` + `expo-sharing` |
| i18n | `react-i18next` + `i18next` |
| Fechas | `date-fns` |

---

## Estructura de navegación
```
AppNavigator
├── AuthStack  (Login, Register)
└── MainApp
    ├── PatientTabNavigator     ← rol = 'paciente' (o sin rol)
    │   ├── HomeStack           (Home → SearchDoctors → DoctorProfile → BookAppointment → ChatConversacion)
    │   ├── AppointmentsStack   (Appointments → Review → ChatConversacion)
    │   ├── MessagesStack       (Messages → ChatConversacion)
    │   ├── NotificationsStack  (Notifications)
    │   └── ProfileStack        (Profile → Favoritos → SearchDoctors → DoctorProfile)
    └── DoctorTabNavigator      ← rol = 'medico'
        ├── DoctorHomeTab       (DoctorHome → DoctorAppointments → QRScanner → DoctorAvailability)
        ├── DoctorCitasTab      (DoctorAppointments → QRScanner)
        ├── DoctorDisponibilidad
        ├── DoctorChatTab       (DoctorChat → DoctorChatConversacion)
        └── DoctorProfileTab    (DoctorProfileEdit)
```

---

## Reglas de diseño
- **Colores**: siempre desde `src/constants/colors.js`, nunca hardcodeados.
- **Iconos**: solo `Ionicons` de `@expo/vector-icons`. Sin emojis como íconos.
- **Storage buckets**: `Avatars` (pacientes), `Perfiles` (médicos) — ambos públicos.
- **Uploads**: siempre `FormData` (blob/arrayBuffer no funcionan en React Native).
- **No triggers en BD**: toda la lógica va en los servicios JS.
- **auth.service.js**: NO MODIFICAR jamás.

---

## Configuración de entorno
```bash
npx expo install react-native-maps react-native-qrcode-svg expo-print expo-sharing
npx expo install expo-camera
npx expo install react-i18next i18next
npx expo install expo-notifications expo-device @react-native-community/netinfo

# Variables de entorno (.env)
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```

---

## Base de Datos — Tablas

**perfiles** — id → auth.users, nombre, apellido, celular, fecha_nacimiento, foto_url, rol ('paciente'|'medico'), tipo_documento ('cedula'|'pasaporte'|'ruc'), numero_documento, push_token, created_at

**especialidades** — id, nombre, descripcion

**medicos** — id → auth.users, especialidad_id, genero, descripcion, trayectoria, anios_experiencia, foto_url, calificacion_promedio, dias_atencion, hora_inicio, hora_fin, activo, verificado

**consultorios** — id, medico_id → medicos, nombre, direccion, ciudad, latitud, longitud, telefono, precio_consulta, activo

**horarios_disponibles** — id, medico_id, fecha, hora_inicio, hora_fin, disponible (boolean)

**bloqueos_horario** — id, medico_id → medicos, fecha, hora_inicio (null = día completo), hora_fin (null = día completo), motivo

**citas** — id, paciente_id, medico_id, horario_id, motivo, para_otra_persona, nombre_paciente_real, edad_paciente, genero_paciente, estado ('confirmada'|'completada'|'cancelada'|'reprogramada'), cita_original_id, created_at

**cambios_cita** — id, cita_id, tipo, motivo_tipo, motivo_detalle, realizado_por

**calificaciones** — id, cita_id (unique), paciente_id, medico_id, estrellas (1-5), comentario

**favoritos** — id, paciente_id, medico_id

**notificaciones** — id, usuario_id, titulo, mensaje, tipo, leida, cita_id

**mensajes** — id, cita_id, remitente_id, contenido, leido, created_at

---

## Lógica importante de BD

- **Sin triggers** — toda la lógica va en los servicios JS
- **INSERT perfiles** → RPC `registrar_paciente(p_id, p_nombre, p_apellido, p_celular, p_fecha_nacimiento, p_tipo_documento DEFAULT 'cedula', p_numero_documento DEFAULT NULL)`
- **Concurrencia en reservas** → `UPDATE horarios_disponibles SET disponible=false WHERE id=$id AND disponible=true RETURNING id`
- **Reagendar** → cambiar estado a 'reprogramada', liberar horario, crear cita nueva, registrar en `cambios_cita`
- **Roles** → leer `perfiles.rol` al autenticarse y redirigir al navegador correcto
- **Subir fotos** → usar `FormData` obligatoriamente para Supabase Storage
- **Chat bloqueado** → citas con estado `completada` o `cancelada` no permiten enviar mensajes, solo lectura
- **QR** → mostrar únicamente en citas con estado `confirmada`
- **Completar cita** → el médico escanea el QR del paciente, la cita se marca automáticamente como `completada`
- **Cancelación automática** → Edge Function diaria cancela citas `confirmada` cuya fecha pasó hace más de 24h sin escaneo de QR

---

## Datos de prueba
- **Paciente:** prueba@gmail.com — ID: `b9bb0892-45bd-4bf6-ac4c-6a7843393598`
- **Cardiólogo:** dr.torres@mediturno.test — ID: `618337ca-f972-410e-ac03-fce59ef93be1`
- **Pediatra:** dra.vega@mediturno.test — ID: `9cfac4b2-d2eb-4eaf-b6f4-742aa87b8c64`

---

## Correcciones — Bloque 2

> Estado de cada petición de este bloque. ✅ completado · ⚠️ parcial.

**1. Documento de identidad en el registro — ✅ COMPLETADO**
- BD ya tiene `tipo_documento` / `numero_documento` y el RPC ampliado (lo hizo el usuario).
- `auth.service.js`: `register()` reenvía `tipo_documento` y `numero_documento` al RPC y al `signUp` (modificación autorizada para este caso).
- `RegisterScreen`: selector Cédula / Pasaporte / RUC + campo número (teclado y `maxLength` por tipo).
- `src/utils/documentos.js`: validación — cédula EC (módulo 10 + provincia 01–24), RUC (13 díg.), pasaporte (alfanumérico ≥5).
- Estos campos NO aparecen ni se editan en el perfil (decisión del usuario).

**2. Bug del teclado en el chat (Android) — ✅ COMPLETADO**
- `PatientTabNavigator`: se oculta el tab bar en `ChatConversacion`/`MessagesConversacion` (`getFocusedRouteNameFromRoute`), eliminando el solape.
- `ChatConversacionScreen`: `SafeAreaView` con borde `bottom`; `KeyboardAvoidingView` con `padding` en iOS y `undefined` en Android (window se redimensiona solo); offset 0.

**3. Espaciado de los modales (idioma y filtros) — ✅ COMPLETADO**
- `Modal` con `statusBarTranslucent` + `paddingBottom: insets.bottom + N` (`useSafeAreaInsets`) en `ProfileScreen` (idioma) y `SearchDoctorsScreen` (filtros). El sheet llega al fondo y libera la barra de gestos.

**4. Especialidad como submenú en filtros — ✅ COMPLETADO**
- `SearchDoctorsScreen`: la especialidad es una fila-selector que abre un segundo bottom sheet con la lista (check en la activa). Se eliminaron estilos muertos (`chip*`, `espChip*`, `espFila`).

**5. Edición de datos personales en pantalla aparte — ✅ COMPLETADO**
- Nueva `EditPersonalDataScreen` (en `ProfileStack`) con el formulario (nombre, apellido, celular, fecha nac.).
- `ProfileScreen`: datos en solo lectura + botón «Editar datos personales»; se conserva el cambio de foto por el avatar. Sin campos de documento.

**6. PDF del comprobante ampliado — ✅ COMPLETADO**
- `AppointmentDetailScreen`/`generarHtml`: celular del médico; paciente (nombre completo, tipo+número documento, fecha nac., celular); consultorio (nombre, dirección, teléfono, costo) con mapa estático + enlace a Google Maps; y recomendaciones (llegar 15 min antes, cancelar/reagendar hasta 24 h antes, presentar documento).
- Datos extra cargados con `getMedicoById` + consulta a `perfiles`. El detalle en pantalla ahora también muestra la sección Consultorio con mapa.

**7. i18n en subpantallas — ✅ COMPLETADO (con 1 pendiente menor)**
- Helper `getDateLocale()` en `src/i18n`: las fechas de `date-fns` siguen el idioma activo (reemplazado el `locale: es` fijo en todas las pantallas de paciente).
- Claves nuevas en `es.js`/`en.js` y traducción de: Detalle de cita, Citas, Home, Buscar doctores, Mensajes, Reseña, Cancelar, Reagendar, Notificaciones, Chat y stats de Perfil médico.
- No se traduce contenido del usuario (`cita.motivo`) — correcto.
- ⚠️ Pendiente menor: etiquetas internas de `BookAppointmentScreen` (sus fechas SÍ ya cambian de idioma).

**8. Bloqueo de acciones en citas completadas/canceladas — ✅ COMPLETADO**
- `AppointmentDetailScreen`: chat/reagendar/cancelar solo en `confirmada`.
- Completadas: solo reseña; botón «Calificar» solo si no hay calificación (`getCalificacionByCita`). Tras reseñar, nota «ya calificaste» y ninguna acción.
- Canceladas: ninguna acción; nota informativa.

---

## Correcciones — Bloque 3

> Estado de cada petición de este bloque. ✅ completado · ⚠️ parcial.

**1. Teclado tapa el input del chat — ✅ COMPLETADO**
- `ChatConversacionScreen`: `KeyboardAvoidingView` con `behavior="padding"` en ambas plataformas (antes Android usaba `undefined` y el teclado tapaba lo que se escribía). Como el tab bar ya se oculta en el chat, el input sube por encima del teclado.

**2. i18n faltante (Favoritos, Cambiar contraseña, 3 pasos de agendamiento) — ✅ COMPLETADO**
- `FavoritosScreen`, `ChangePasswordScreen` y `BookAppointmentScreen` (pasos Fecha/Datos/Resumen, labels, placeholders, botones) ahora usan `t()`. Claves nuevas en `es.js`/`en.js`.

**3. Tab Citas abría el detalle en vez de la lista — ✅ COMPLETADO**
- `PatientTabNavigator`: la `AppointmentsTab` tiene un listener `tabPress` que navega siempre a `Appointments` (la lista con pestañas Próximas/Completadas/Canceladas).

**4. PDF del comprobante — ✅ COMPLETADO**
- Logo de la app (`assets/logo.png`) a la derecha del header azul, embebido como base64 (`src/constants/logoBase64.js`, porque expo-print no resuelve `require()` dentro del HTML).
- Quitado el mapa estático y el enlace «Cómo llegar».
- Quitada la recomendación «presenta tu documento…».
- «Detalles de la cita» y «Consultorio» unidos en una sola tarjeta (subtítulo interno «Consultorio»).
- Consultorio: «Nombre» → «Lugar»; quitado el teléfono.
- Estado en texto normal en negrita (sin el chip verde).
- Layout compactado (paddings/fuentes) para entrar en una sola página.

**5. Filtro de edad 18+ en selectores de fecha — ✅ COMPLETADO**
- `RegisterScreen` y `EditPersonalDataScreen`: `maximumDate` = hoy − 18 años (`fechaMaximaNacimiento(18)`), y validación de respaldo `esMayorDeEdad()` en el submit.

**6. Validación de celular ecuatoriano — ✅ COMPLETADO**
- `validarCelularEC()` en `src/utils/documentos.js`: móvil de 10 dígitos que empieza en `09` (acepta también `+593…`). Aplicada en `RegisterScreen`, `EditPersonalDataScreen` y `DoctorProfileEditScreen`.

**7. Pantalla de pago (simulada) tras el paso 3 — ✅ COMPLETADO**
- Nueva `PaymentScreen` (registrada en `HomeStack`). El paso 3 del agendamiento ahora dice «Ir a pagar» y navega ahí.
- UI visual: tarjeta animada, método (crédito/débito), campos de tarjeta con formato, total. El botón «Pagar y confirmar» simula el procesamiento (1.4 s) y recién ahí llama a `crearCita` (lógica movida desde `BookAppointmentScreen`).

**8. Alertas bonitas y consistentes — ✅ COMPLETADO**
- Nuevo `DialogContext` (`src/context/DialogContext.jsx`, montado en `App.js`): modal centrado y animado con ícono por tipo (info/éxito/error/advertencia/pregunta), API `alert()`, `confirm()` y `showDialog()`.
- Reemplazados TODOS los `Alert.alert` nativos por el diálogo en: Login, Recuperar contraseña, Registro, Perfil, Editar datos, Cambiar contraseña, Cancelar, Reagendar, Reseña, Agendar, Pago, y pantallas del médico (Citas, Disponibilidad, Editar perfil, Escáner QR).

---

## Correcciones — Bloque 4 (ajustes)

**1. La pantalla de pago seguía visible al volver a Inicio — ✅ COMPLETADO**
- `PaymentScreen`: tras confirmar el pago, además de ir a la pestaña Citas se hace `navigation.popToTop()` para limpiar el stack de Inicio (Home → DoctorProfile → BookAppointment → Payment). Así al regresar a Inicio se ve el Home, no la pantalla de pago.

**2. Reagendar no mostraba las fechas — ✅ COMPLETADO**
- `RescheduleAppointmentScreen`: los contenedores de paso pasaron de `View` a `ScrollView` (igual que en `BookAppointmentScreen`), porque con la nueva arquitectura (Fabric) el `ScrollView` horizontal de fechas colapsaba dentro de un `View` con `flex:1`. Además se le dio fondo (`colors.fondo`) a las tarjetas de día y se volvió defensivo el `dias_atencion`.

**2b. Reagendar no mostraba las HORAS — ✅ COMPLETADO**
- El flujo de 2 pasos (fecha → horario en pantallas separadas) hacía que el componente del horario no mostrara nada (ni los slots ni el estado vacío). Se unificó en una sola pantalla `SelectorFechaHorario` que replica exactamente el patrón probado de `BookAppointmentScreen`: al elegir una fecha aparecen las horas disponibles debajo. Se quitó el indicador de 2 pasos.

**3. Validaciones de registro (cédula y celular) — ✅ COMPLETADO**
- `src/utils/documentos.js` → `validarCedula`: se quitó la verificación del dígito verificador (módulo 10). Ahora solo valida **10 dígitos** y **provincia 01-24** (decisión: app de prueba).
- `maxLength={10}` agregado al campo de celular en `RegisterScreen`, `EditPersonalDataScreen` y `DoctorProfileEditScreen` (antes el campo dejaba escribir más de 10 dígitos aunque la validación los rechazara).

---

## Correcciones — Bloque 5 (lado del médico)

**1. El médico no cargaba sus datos de la BD — ✅ COMPLETADO**
- **Causa:** las consultas del médico traían al paciente con un join embebido por nombre de FK: `perfiles!citas_paciente_id_fkey(...)`. Ese hint no resuelve de forma confiable en PostgREST (la tabla `citas` tiene dos columnas hacia personas, `paciente_id` y `medico_id`, y el FK no apunta directo a `perfiles`). Como PostgREST falla **toda** la consulta si un embed es inválido, las citas/chats salían vacíos. Además todos los errores se silencian (`catch {}` / `if (error) return []`), así que no se veía ningún aviso.
- **Arreglo:** en `doctor.service.js` se reemplazó ese join embebido por **consultas separadas** (helper `mapaPerfilesPacientes`), exactamente el mismo patrón que ya usa el lado del paciente (`getCitasPaciente`). Se mantiene el embed de `horarios_disponibles(...)` porque ese sí resuelve (el paciente lo usa y funciona). Afecta a `getCitasDoctor`, `getCitaByIdParaDoctor` y a la nueva `getConversacionesDoctor` (antes estaba inline en `DoctorChatScreen` con el mismo embed roto).
- Con esto cargan: agenda de hoy (`DoctorHomeScreen`), lista de citas (`DoctorAppointmentsScreen`), detalle al escanear QR (`QRScannerScreen`) y conversaciones (`DoctorChatScreen`).

**2. Perfil del médico reconstruido (antes prácticamente vacío) — ✅ COMPLETADO**
- Antes `DoctorProfileEditScreen` solo mostraba nombre, foto y celular (todo de `perfiles`); **nunca** leía la tabla `medicos`.
- Nuevas funciones en `doctor.service.js`: `getDatosMedico()` (medico + especialidad + consultorio) y `actualizarDatosMedico()`.
- El perfil ahora muestra: especialidad, badge de verificado, calificación; y permite **editar** años de experiencia, días de atención, descripción, trayectoria y celular. Muestra (solo lectura) el horario de atención y los datos del consultorio (nombre, dirección, teléfono, precio).
- Se agregó **Cerrar sesión** en el perfil del médico (no existía).

**Nota sobre bloqueos:** `getBloqueos` es una consulta simple sin joins, así que su código es correcto. Si aún no aparecen bloqueos con datos en la BD, lo más probable es una **política RLS** en `bloqueos_horario` que no permita al médico leer (o que simplemente no haya bloqueos creados todavía). Eso se resuelve en Supabase, no en el código.

---

# PANEL DEL MÉDICO

> Correcciones y mejoras específicas del área del médico. Estado: ✅ completado.

## Bloque A — Citas y detalle

**Ver detalle de citas (también completadas y canceladas) — ✅**
- Nueva pantalla `DoctorCitaDetailScreen` (registrada en `DoctorHomeStack` y `DoctorCitasStack`). Las tarjetas de `DoctorAppointmentsScreen` y la agenda de hoy de `DoctorHomeScreen` ahora son tocables y abren el detalle (`modo: 'detalle'`), para cualquier estado.
- Muestra datos del paciente (documento, fecha de nacimiento, celular, foto) + detalles de la cita. Para traer esos campos se agregó `getPacienteCompleto()` en `doctor.service.js`.

**`cancelarCitaPorMedico` lanzaba `.catch is not a function` — ✅**
- Las queries de Supabase son *thenables* sin `.catch()`. Se reescribieron los inserts de `cambios_cita` y `notificaciones` con `try/catch` + `await` (mismo arreglo en `marcarCitaCompletada`).

## Bloque B — QR

**Resultado del QR en pantalla dedicada (antes era un pop-up) — ✅**
- `QRScannerScreen` ya no muestra un modal: al detectar un QR válido navega a `DoctorCitaDetailScreen` con `modo: 'qr'`, que se ve mejor e incluye más datos del paciente (tipo y número de documento, fecha de nacimiento, foto) y los botones **Marcar como completada** / **Escanear otro**.
- El escáner se reinicia al volver (`useFocusEffect`) para poder escanear de nuevo.

## Bloque C — Chats

**Solo lectura en citas completadas — ✅**
- `DoctorChatScreen` pasa `bloqueado: true` al chat cuando la cita está `completada`; solo se puede escribir en `confirmada`.

**Header del chat mostraba "Dr" vacío — ✅**
- `ChatConversacionScreen` ahora detecta quién mira: si el usuario es el médico de la cita, muestra al **paciente** (nombre/foto); si es el paciente, muestra al médico. Antes siempre intentaba mostrar al médico y desde el panel del doctor salía "Dr " vacío.

**Más info en las tarjetas de chat (médico y paciente) — ✅**
- En `DoctorChatScreen` y `MessagesScreen` (paciente) las tarjetas muestran: **fecha y hora de la cita**, **motivo de consulta** y **fecha/hora del último mensaje**. Se ampliaron `getConversacionesDoctor` y `getConversaciones` (motivo, `hora_fin`, y `ultimoMensaje`). *No se cambió ninguna otra funcionalidad del paciente.*

## Bloque D — Perfil del médico

**Perfil al estilo del paciente — ✅**
- Se conserva la cabecera (avatar, nombre, especialidad, verificado, estrellas).
- El resto es como el panel del paciente: los datos personales se muestran en **solo lectura** con un botón **«Editar datos personales»** que abre `EditPersonalDataScreen` (reutilizada; edita solo nombre, apellido, celular y fecha de nacimiento — los mismos campos que el paciente). El médico ya **no** edita descripción/trayectoria/años/días.
- Se mantienen **Horario de atención** y **Consultorio** en solo lectura, **Cambiar contraseña** y **Cerrar sesión**.
- El tab de perfil pasó a ser un stack (`DoctorProfileStack`: perfil → editar datos → cambiar contraseña).

## Bloque E — Agenda / Disponibilidad

**`DoctorAvailabilityScreen` rediseñada con calendario mensual — ✅**
- Calendario por mes (navegable) donde cada día se colorea según su estado: **verde** = con horarios disponibles, **azul** = con citas agendadas, **rojo/gris** = bloqueado, **sin color** = no atiende. Incluye leyenda.
- Al tocar un día se listan abajo sus horarios con estado (**Libre / Ocupado / Bloqueado**). Desde ahí el médico bloquea un horario libre, lo desbloquea, o **bloquea el día completo** (bloquea todos los libres; las citas agendadas se mantienen).
- Se mantiene la validación de no bloquear un horario con cita activa (`crearBloqueo`). Usa `getAgendaMedico()` (nueva), que combina `horarios_disponibles`, `citas` confirmadas y `bloqueos_horario` del médico autenticado.