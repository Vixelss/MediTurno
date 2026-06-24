import React, { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, Image, KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { format, addDays, isSameDay, parseISO } from 'date-fns'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../../constants/colors'
import { getHorariosDisponibles } from '../../services/appointments.service'
import { useDialog } from '../../context/DialogContext'
import { getDateLocale } from '../../i18n'

function IndicadorPasos({ paso, etiquetas }) {
  return (
    <View style={styles.indicador}>
      {[1, 2, 3].map((n, i) => (
        <React.Fragment key={n}>
          <View style={styles.pasoItem}>
            <View style={[styles.paso, paso >= n && styles.pasoActivo]}>
              {paso > n ? (
                <Ionicons name="checkmark" size={14} color={colors.fondo} />
              ) : (
                <Text style={[styles.pasoNum, paso >= n && styles.pasoNumActivo]}>{n}</Text>
              )}
            </View>
            <Text style={[styles.pasoLabel, paso >= n && styles.pasoLabelActivo]}>
              {etiquetas[i]}
            </Text>
          </View>
          {n < 3 && <View style={[styles.lineaPaso, paso > n && styles.lineaPasoActiva]} />}
        </React.Fragment>
      ))}
    </View>
  )
}

function PasoFechaHorario({ medico, fechaSeleccionada, onSeleccionarFecha, horarioSeleccionado, onSeleccionarHorario, t }) {
  const dias = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i + 1))
  const [horarios, setHorarios] = useState([])
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    if (!fechaSeleccionada) { setHorarios([]); return }
    setCargando(true)
    getHorariosDisponibles(medico.id, format(fechaSeleccionada, 'yyyy-MM-dd'))
      .then(setHorarios)
      .catch(() => setHorarios([]))
      .finally(() => setCargando(false))
  }, [fechaSeleccionada, medico.id])

  return (
    <ScrollView style={styles.pasoContenido} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
      <Text style={styles.pasoTitulo}>{t('fecha_y_horario')}</Text>
      <View style={styles.horarioAtencionWrap}>
        <Ionicons name="time-outline" size={14} color={colors.textoS} />
        <Text style={styles.pasoSub}>{t('horario_atencion')}: {medico.dias_atencion}</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.diasScroll}>
        {dias.map(dia => {
          const activo = fechaSeleccionada && isSameDay(dia, fechaSeleccionada)
          return (
            <TouchableOpacity
              key={dia.toISOString()}
              style={[styles.diaBtn, activo && styles.diaBtnActivo]}
              onPress={() => { onSeleccionarFecha(dia); onSeleccionarHorario(null) }}
            >
              <Text style={[styles.diaNombre, activo && styles.diaTextoActivo]}>
                {format(dia, 'EEE', { locale: getDateLocale() }).toUpperCase()}
              </Text>
              <Text style={[styles.diaNum, activo && styles.diaTextoActivo]}>
                {format(dia, 'd')}
              </Text>
              <Text style={[styles.diaMes, activo && styles.diaTextoActivo]}>
                {format(dia, 'MMM', { locale: getDateLocale() })}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {fechaSeleccionada && (
        <View style={{ marginTop: 24 }}>
          <Text style={styles.seccionLabel}>
            {t('horarios_disponibles')} — {format(fechaSeleccionada, "EEEE d 'de' MMMM", { locale: getDateLocale() })}
          </Text>
          {cargando ? (
            <ActivityIndicator color={colors.primario} style={{ marginTop: 20 }} />
          ) : horarios.length === 0 ? (
            <View style={styles.sinHorariosWrap}>
              <Ionicons name="time-outline" size={28} color={colors.textoClaro} />
              <Text style={styles.sinHorarios}>{t('sin_horarios_dia')}</Text>
            </View>
          ) : (
            <View style={styles.horariosGrid}>
              {horarios.map(h => {
                const activo = horarioSeleccionado?.id === h.id
                return (
                  <TouchableOpacity
                    key={h.id}
                    style={[styles.horarioBtn, activo && styles.horarioBtnActivo]}
                    onPress={() => onSeleccionarHorario(h)}
                  >
                    <Text style={[styles.horarioTexto, activo && styles.horarioTextoActivo]}>
                      {h.hora_inicio.slice(0, 5)}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  )
}

function PasoDatos({ form, onChange, t }) {
  const generos = [
    { valor: 'masculino', clave: 'masculino' },
    { valor: 'femenino',  clave: 'femenino' },
  ]
  return (
    <ScrollView style={styles.pasoContenido} contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Text style={styles.pasoTitulo}>{t('datos_cita')}</Text>

      <Text style={styles.label}>{t('motivo_consulta')}</Text>
      <TextInput
        style={[styles.input, styles.inputArea]}
        value={form.motivo}
        onChangeText={v => onChange('motivo', v)}
        placeholder={t('motivo_placeholder')}
        placeholderTextColor={colors.textoClaro}
        multiline
        numberOfLines={3}
      />

      <Text style={styles.label}>{t('para_otra_persona_q')}</Text>
      <View style={styles.toggleFila}>
        {[{ clave: 'opcion_no', val: false }, { clave: 'opcion_si', val: true }].map(({ clave, val }) => {
          const activo = form.paraOtra === val
          return (
            <TouchableOpacity
              key={clave}
              style={[styles.toggleBtn, activo && styles.toggleBtnActivo]}
              onPress={() => onChange('paraOtra', val)}
            >
              <Text style={[styles.toggleTexto, activo && styles.toggleTextoActivo]}>{t(clave)}</Text>
            </TouchableOpacity>
          )
        })}
      </View>

      {form.paraOtra && (
        <>
          <Text style={styles.label}>{t('nombre_paciente')}</Text>
          <TextInput
            style={styles.input}
            value={form.nombreOtro}
            onChangeText={v => onChange('nombreOtro', v)}
            placeholder={t('nombre_completo')}
            placeholderTextColor={colors.textoClaro}
          />
          <Text style={styles.label}>{t('label_edad')}</Text>
          <TextInput
            style={styles.input}
            value={form.edadOtro}
            onChangeText={v => onChange('edadOtro', v)}
            placeholder={t('edad_ph')}
            placeholderTextColor={colors.textoClaro}
            keyboardType="numeric"
          />
          <Text style={styles.label}>{t('label_genero')}</Text>
          <View style={styles.toggleFila}>
            {generos.map(({ valor, clave }) => {
              const activo = form.generoOtro === valor
              return (
                <TouchableOpacity
                  key={valor}
                  style={[styles.toggleBtn, activo && styles.toggleBtnActivo]}
                  onPress={() => onChange('generoOtro', valor)}
                >
                  <Text style={[styles.toggleTexto, activo && styles.toggleTextoActivo]}>{t(clave)}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </>
      )}
    </ScrollView>
  )
}

function PasoResumen({ medico, fecha, horario, form, nombreMedico, t }) {
  return (
    <ScrollView style={styles.pasoContenido} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
      <Text style={styles.pasoTitulo}>{t('resumen_cita')}</Text>
      <Text style={styles.pasoSub}>{t('resumen_sub')}</Text>

      <View style={styles.resumenCard}>
        <View style={styles.resumenFila}>
          {medico.foto_url ? (
            <Image source={{ uri: medico.foto_url }} style={styles.resumenAvatar} />
          ) : (
            <View style={[styles.resumenAvatar, styles.resumenAvatarPH]}>
              <Text style={{ color: colors.primario, fontWeight: '700', fontSize: 18 }}>
                {(medico.perfil?.nombre ?? 'D')[0].toUpperCase()}
              </Text>
            </View>
          )}
          <View>
            <Text style={styles.resumenNombre}>{nombreMedico}</Text>
            <Text style={styles.resumenEsp}>{medico.especialidades?.nombre}</Text>
          </View>
        </View>

        <View style={styles.resumenDivisor} />

        <FilaResumen label={t('label_fecha')} valor={format(fecha, "EEEE d 'de' MMMM yyyy", { locale: getDateLocale() })} icono="calendar-outline" />
        <FilaResumen label={t('label_hora')} valor={`${horario.hora_inicio.slice(0, 5)} – ${horario.hora_fin.slice(0, 5)}`} icono="time-outline" />
        <FilaResumen label={t('label_motivo')} valor={form.motivo} icono="document-text-outline" />
        {form.paraOtra && (
          <>
            <FilaResumen label={t('label_para')} valor={form.nombreOtro} icono="person-outline" />
            {form.edadOtro ? <FilaResumen label={t('label_edad')} valor={`${form.edadOtro} ${t('anios')}`} icono="person-outline" /> : null}
            {form.generoOtro ? <FilaResumen label={t('label_genero')} valor={form.generoOtro} icono="person-outline" /> : null}
          </>
        )}
      </View>
    </ScrollView>
  )
}

function FilaResumen({ label, valor, icono }) {
  return (
    <View style={styles.filaResumen}>
      <View style={styles.filaResumenLabelWrap}>
        {icono && <Ionicons name={icono} size={14} color={colors.textoS} />}
        <Text style={styles.filaResumenLabel}>{label}</Text>
      </View>
      <Text style={styles.filaResumenValor}>{valor}</Text>
    </View>
  )
}

export default function BookAppointmentScreen({ route, navigation }) {
  const { medico } = route.params
  const { t } = useTranslation()
  const dialog = useDialog()
  const [paso, setPaso] = useState(1)
  const [fecha, setFecha] = useState(null)
  const [horario, setHorario] = useState(null)
  const [form, setForm] = useState({ motivo: '', paraOtra: false, nombreOtro: '', edadOtro: '', generoOtro: '' })

  const etiquetasPasos = [t('paso_fecha'), t('paso_datos'), t('paso_resumen')]
  const nombreMedico = `Dr${medico.genero === 'femenino' ? 'a' : ''}. ${medico.perfil?.nombre ?? ''} ${medico.perfil?.apellido ?? ''}`

  function cambiarForm(campo, valor) {
    setForm(prev => ({ ...prev, [campo]: valor }))
  }

  function siguiente() {
    if (paso === 1) {
      if (!fecha) { dialog.alert('', t('nueva_fecha'), 'advertencia'); return }
      if (!horario) { dialog.alert('', t('selecciona_horario'), 'advertencia'); return }
      setPaso(2)
    } else if (paso === 2) {
      if (!form.motivo.trim()) { dialog.alert('', t('motivo_consulta'), 'advertencia'); return }
      if (form.paraOtra && !form.nombreOtro.trim()) { dialog.alert('', t('nombre_paciente'), 'advertencia'); return }
      setPaso(3)
    } else {
      // Paso 3: ir a la pantalla de pago (simulada), que confirma la cita.
      navigation.navigate('Payment', { medico, horario, fecha, form, nombreMedico })
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => paso > 1 ? setPaso(p => p - 1) : navigation.goBack()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>
          <View style={styles.headerMedico}>
            {medico.foto_url ? (
              <Image source={{ uri: medico.foto_url }} style={styles.headerAvatar} />
            ) : (
              <View style={[styles.headerAvatar, styles.headerAvatarPlaceholder]}>
                <Text style={{ color: colors.primario, fontWeight: '700' }}>
                  {(medico.perfil?.nombre ?? 'D')[0].toUpperCase()}
                </Text>
              </View>
            )}
            <View>
              <Text style={styles.headerNombre}>{nombreMedico}</Text>
              <Text style={styles.headerEsp}>{medico.especialidades?.nombre}</Text>
            </View>
          </View>
          <IndicadorPasos paso={paso} etiquetas={etiquetasPasos} />
        </View>

        {paso === 1 && (
          <PasoFechaHorario
            medico={medico}
            fechaSeleccionada={fecha}
            onSeleccionarFecha={setFecha}
            horarioSeleccionado={horario}
            onSeleccionarHorario={setHorario}
            t={t}
          />
        )}
        {paso === 2 && (
          <PasoDatos form={form} onChange={cambiarForm} t={t} />
        )}
        {paso === 3 && (
          <PasoResumen medico={medico} fecha={fecha} horario={horario} form={form} nombreMedico={nombreMedico} t={t} />
        )}

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.btnContinuar}
            onPress={siguiente}
          >
            <Text style={styles.btnContinuarTexto}>{paso === 3 ? t('ir_a_pagar') : t('continuar')}</Text>
            <Ionicons
              name={paso === 3 ? 'card-outline' : 'arrow-forward'}
              size={18}
              color={colors.fondo}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },

  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerMedico: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20 },
  headerAvatarPlaceholder: { backgroundColor: colors.primarioClaro, justifyContent: 'center', alignItems: 'center' },
  headerNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  headerEsp: { fontSize: 13, color: colors.textoS },

  indicador: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  pasoItem: { alignItems: 'center', gap: 4 },
  paso: {
    width: 30, height: 30, borderRadius: 15,
    borderWidth: 2, borderColor: colors.borde,
    justifyContent: 'center', alignItems: 'center',
  },
  pasoActivo: { borderColor: colors.primario, backgroundColor: colors.primario },
  pasoNum: { fontSize: 13, fontWeight: '700', color: colors.textoClaro },
  pasoNumActivo: { color: colors.fondo },
  pasoLabel: { fontSize: 10, color: colors.textoClaro, fontWeight: '500' },
  pasoLabelActivo: { color: colors.primario },
  lineaPaso: { flex: 1, height: 2, backgroundColor: colors.borde, marginHorizontal: 4, marginBottom: 14 },
  lineaPasoActiva: { backgroundColor: colors.primario },

  pasoContenido: { flex: 1, padding: 20 },
  pasoTitulo: { fontSize: 18, fontWeight: '700', color: colors.textoP, marginBottom: 4 },
  horarioAtencionWrap: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 20 },
  pasoSub: { fontSize: 13, color: colors.textoS, textTransform: 'capitalize' },

  seccionLabel: { fontSize: 14, fontWeight: '600', color: colors.textoP, marginBottom: 12 },

  diasScroll: { flexGrow: 0 },
  diaBtn: {
    alignItems: 'center', paddingVertical: 14, paddingHorizontal: 14,
    borderRadius: 12, borderWidth: 1, borderColor: colors.borde,
    marginRight: 8, backgroundColor: colors.fondo, minWidth: 68,
  },
  diaBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  diaNombre: { fontSize: 11, color: colors.textoS, fontWeight: '600' },
  diaNum: { fontSize: 22, fontWeight: '700', color: colors.textoP, marginVertical: 2 },
  diaMes: { fontSize: 11, color: colors.textoClaro },
  diaTextoActivo: { color: colors.fondo },

  sinHorariosWrap: { alignItems: 'center', marginTop: 24, gap: 8 },
  sinHorarios: { textAlign: 'center', color: colors.textoS, fontSize: 14 },
  horariosGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  horarioBtn: {
    paddingVertical: 12, paddingHorizontal: 20,
    borderRadius: 8, borderWidth: 1, borderColor: colors.borde,
    backgroundColor: colors.fondo,
  },
  horarioBtnActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  horarioTexto: { fontSize: 15, fontWeight: '600', color: colors.textoP },
  horarioTextoActivo: { color: colors.fondo },

  label: { fontSize: 14, fontWeight: '500', color: colors.textoP, marginBottom: 6, marginTop: 16 },
  input: {
    height: 50, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 10, paddingHorizontal: 14, fontSize: 15,
    color: colors.textoP, backgroundColor: colors.fondo,
  },
  inputArea: { height: 88, paddingTop: 12, textAlignVertical: 'top' },
  toggleFila: { flexDirection: 'row', gap: 10 },
  toggleBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 8,
    borderWidth: 1, borderColor: colors.borde,
    alignItems: 'center', backgroundColor: colors.fondo,
  },
  toggleBtnActivo: { backgroundColor: colors.primarioClaro, borderColor: colors.primario },
  toggleTexto: { fontSize: 14, color: colors.textoS, fontWeight: '500' },
  toggleTextoActivo: { color: colors.primario, fontWeight: '700' },

  resumenCard: {
    borderWidth: 1, borderColor: colors.borde,
    borderRadius: 12, overflow: 'hidden',
  },
  resumenFila: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, backgroundColor: colors.fondoGris,
  },
  resumenAvatar: { width: 48, height: 48, borderRadius: 24 },
  resumenAvatarPH: {
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  resumenNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  resumenEsp: { fontSize: 13, color: colors.textoS },
  resumenDivisor: { height: 1, backgroundColor: colors.borde },
  filaResumen: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  filaResumenLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filaResumenLabel: { fontSize: 14, color: colors.textoS },
  filaResumenValor: { fontSize: 14, color: colors.textoP, fontWeight: '500', flex: 1, textAlign: 'right' },

  footer: { padding: 16, borderTopWidth: 1, borderTopColor: colors.borde },
  btnContinuar: {
    height: 52, backgroundColor: colors.primario,
    borderRadius: 12, justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 8,
  },
  btnDeshabilitado: { opacity: 0.6 },
  btnContinuarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
})
