import React, { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Image, ActivityIndicator, Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import MapView, { Marker } from 'react-native-maps'
import QRCode from 'react-native-qrcode-svg'
import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { format, parseISO } from 'date-fns'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { getCitaById } from '../../services/appointments.service'
import { getMedicoById } from '../../services/doctors.service'
import { getCalificacionByCita } from '../../services/reviews.service'
import { supabase } from '../../services/supabase'
import { useTranslation } from 'react-i18next'
import { getDateLocale } from '../../i18n'
import { LOGO_BASE64 } from '../../constants/logoBase64'

const DOC_LABEL = { cedula: 'Cédula', pasaporte: 'Pasaporte', ruc: 'RUC' }

function fechaCorta(isoDate) {
  if (!isoDate) return '—'
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

function FilaInfo({ label, valor, icono }) {
  return (
    <View style={styles.fila}>
      <View style={styles.filaLabelWrap}>
        {icono && <Ionicons name={icono} size={14} color={colors.textoS} />}
        <Text style={styles.filaLabel}>{label}</Text>
      </View>
      <Text style={styles.filaValor} numberOfLines={2}>{valor}</Text>
    </View>
  )
}

function generarHtml({ cita, paciente, nombreMedico, medicoCelular, consultorio, fecha, hora, horaFin }) {
  const estadoLabel = { confirmada: 'Confirmada', completada: 'Completada', cancelada: 'Cancelada', reprogramada: 'Reprogramada' }[cita.estado] ?? cita.estado

  const docLabel = DOC_LABEL[paciente?.tipo_documento] ?? 'Documento'
  const nombrePaciente = paciente ? `${paciente.nombre ?? ''} ${paciente.apellido ?? ''}`.trim() : '—'

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Helvetica Neue',Arial,sans-serif;background:#fff;color:#1E293B}
    .page{max-width:600px;margin:0 auto;background:#fff}
    .header{background:#2563EB;padding:20px 28px;color:#fff;
      display:flex;justify-content:space-between;align-items:center}
    .header-logo{font-size:20px;font-weight:700;letter-spacing:-0.5px}
    .header-sub{font-size:12px;opacity:0.85;margin-top:2px}
    .header-badge{display:inline-block;margin-top:10px;background:rgba(255,255,255,0.2);
      padding:4px 12px;border-radius:20px;font-size:11px;font-weight:600}
    .logo-img{width:54px;height:54px;object-fit:contain;background:#fff;border-radius:12px;padding:6px}
    .body{padding:18px 28px 22px}
    .section{margin-bottom:14px}
    .section-title{font-size:10px;font-weight:700;color:#94A3B8;letter-spacing:0.8px;
      text-transform:uppercase;margin-bottom:7px}
    .card{border:1px solid #E2E8F0;border-radius:10px;overflow:hidden}
    .row{display:flex;justify-content:space-between;align-items:flex-start;
      padding:8px 14px;border-bottom:1px solid #F1F5F9}
    .row:last-child{border-bottom:none}
    .subhead{padding:8px 14px;background:#F8FAFC;font-size:10px;font-weight:700;
      color:#64748B;letter-spacing:0.6px;text-transform:uppercase;border-bottom:1px solid #F1F5F9}
    .label{font-size:12.5px;color:#64748B;flex-shrink:0;margin-right:16px}
    .value{font-size:12.5px;font-weight:600;color:#1E293B;text-align:right}
    .tips{background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:12px 14px}
    .tip{display:flex;gap:7px;font-size:12px;color:#1E40AF;line-height:1.4;margin-bottom:6px}
    .tip:last-child{margin-bottom:0}
    .tip b{font-weight:700}
    .id-box{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;
      padding:8px 12px;font-family:monospace;font-size:10.5px;color:#64748B;
      word-break:break-all;margin-top:6px}
    .footer{border-top:1px solid #E2E8F0;padding:12px 28px;text-align:center;
      font-size:10.5px;color:#94A3B8}
  </style>
</head>
<body>
<div class="page">
  <div class="header">
    <div>
      <div class="header-logo">MediTurno</div>
      <div class="header-sub">Comprobante de cita médica</div>
      <div class="header-badge">${estadoLabel}</div>
    </div>
    <img class="logo-img" src="${LOGO_BASE64}" alt="MediTurno"/>
  </div>
  <div class="body">
    <div class="section">
      <div class="section-title">Médico</div>
      <div class="card">
        <div class="row"><span class="label">Nombre</span><span class="value">${nombreMedico}</span></div>
        <div class="row"><span class="label">Especialidad</span><span class="value">${cita.medicos?.especialidades?.nombre ?? '—'}</span></div>
        <div class="row"><span class="label">Celular</span><span class="value">${medicoCelular ?? '—'}</span></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Paciente</div>
      <div class="card">
        <div class="row"><span class="label">Nombre completo</span><span class="value">${nombrePaciente}</span></div>
        <div class="row"><span class="label">${docLabel}</span><span class="value">${paciente?.numero_documento ?? '—'}</span></div>
        <div class="row"><span class="label">Fecha de nacimiento</span><span class="value">${fechaCorta(paciente?.fecha_nacimiento)}</span></div>
        <div class="row"><span class="label">Celular</span><span class="value">${paciente?.celular ?? '—'}</span></div>
        ${cita.para_otra_persona ? `
        <div class="row"><span class="label">Atendido para</span><span class="value">${cita.nombre_paciente_real ?? '—'}</span></div>
        ${cita.edad_paciente ? `<div class="row"><span class="label">Edad</span><span class="value">${cita.edad_paciente} años</span></div>` : ''}
        ` : ''}
      </div>
    </div>

    <div class="section">
      <div class="section-title">Detalles de la cita</div>
      <div class="card">
        <div class="row"><span class="label">Fecha</span><span class="value">${fecha}</span></div>
        <div class="row"><span class="label">Horario</span><span class="value">${hora} – ${horaFin}</span></div>
        <div class="row"><span class="label">Motivo</span><span class="value">${cita.motivo ?? '—'}</span></div>
        <div class="row"><span class="label">Estado</span><span class="value">${estadoLabel}</span></div>
        ${consultorio ? `
        <div class="subhead">Consultorio</div>
        ${consultorio.nombre ? `<div class="row"><span class="label">Lugar</span><span class="value">${consultorio.nombre}</span></div>` : ''}
        ${consultorio.direccion ? `<div class="row"><span class="label">Dirección</span><span class="value">${consultorio.direccion}${consultorio.ciudad ? `, ${consultorio.ciudad}` : ''}</span></div>` : ''}
        ${consultorio.precio_consulta != null ? `<div class="row"><span class="label">Costo de consulta</span><span class="value">$${consultorio.precio_consulta}</span></div>` : ''}
        ` : ''}
      </div>
    </div>

    <div class="section">
      <div class="section-title">Recomendaciones</div>
      <div class="tips">
        <div class="tip"><b>•</b><span>Llega <b>15 minutos antes</b> de la hora de tu cita para tu registro.</span></div>
        <div class="tip"><b>•</b><span>Recuerda que puedes <b>cancelar o reagendar hasta 24 horas antes</b> de la cita.</span></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Código de cita</div>
      <div class="id-box">${cita.id}</div>
    </div>
  </div>
  <div class="footer">
    Comprobante generado por MediTurno · ${new Date().toLocaleDateString('es-EC', { day:'2-digit', month:'long', year:'numeric' })}
  </div>
</div>
</body>
</html>`
}

export default function AppointmentDetailScreen({ route, navigation }) {
  const { cita: citaParam, citaId } = route.params
  const [cita, setCita] = useState(citaParam ?? null)
  const [cargando, setCargando] = useState(!citaParam && !!citaId)
  const [exportando, setExportando] = useState(false)
  const [consultorio, setConsultorio] = useState(null)
  const [medicoCelular, setMedicoCelular] = useState(null)
  const [calificacion, setCalificacion] = useState(null)
  const [mapModalVisible, setMapModalVisible] = useState(false)
  const { perfil } = useAuth()
  const { t } = useTranslation()

  useEffect(() => {
    if (!citaParam && citaId) {
      setCargando(true)
      getCitaById(citaId)
        .then(setCita)
        .catch(() => setCita(null))
        .finally(() => setCargando(false))
    }
  }, [citaId, citaParam])

  // Carga datos extra: consultorio, celular del médico y (si aplica) la calificación.
  useEffect(() => {
    const medicoId = cita?.medicos?.id
    if (!medicoId) return
    getMedicoById(medicoId).then(m => setConsultorio(m?.consultorio ?? null)).catch(() => {})
    supabase.from('perfiles').select('celular').eq('id', medicoId).single()
      .then(({ data }) => setMedicoCelular(data?.celular ?? null))
    if (cita?.estado === 'completada' && cita?.id) {
      getCalificacionByCita(cita.id).then(setCalificacion).catch(() => {})
    }
  }, [cita?.medicos?.id, cita?.estado, cita?.id])

  if (cargando) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator style={{ flex: 1 }} color={colors.primario} size="large" />
      </SafeAreaView>
    )
  }

  if (!cita) {
    return (
      <SafeAreaView style={styles.safe}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, { margin: 20 }]}>
          <Ionicons name="arrow-back" size={22} color={colors.primario} />
        </TouchableOpacity>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: colors.textoS }}>{t('cita_no_encontrada')}</Text>
        </View>
      </SafeAreaView>
    )
  }

  const medico = cita.medicos
  const perfilMedico = medico?.perfil
  const horario = cita.horarios_disponibles
  const nombreMedico = `Dr${medico?.genero === 'femenino' ? 'a' : ''}. ${perfilMedico?.nombre ?? ''} ${perfilMedico?.apellido ?? ''}`
  const locale = getDateLocale()
  const fecha = horario?.fecha ? format(parseISO(horario.fecha), "EEEE d 'de' MMMM yyyy", { locale }) : '—'
  const hora = horario?.hora_inicio?.slice(0, 5) ?? '—'
  const horaFin = horario?.hora_fin?.slice(0, 5) ?? '—'
  const hasMap = consultorio?.latitud != null && consultorio?.longitud != null

  // Restricciones por estado: solo las citas confirmadas permiten acciones.
  const puedeReagendar = cita.estado === 'confirmada'
  const puedeCanc = cita.estado === 'confirmada'
  const puedeChat = cita.estado === 'confirmada'
  const puedeCalificar = cita.estado === 'completada' && !calificacion

  const estadoColor = {
    confirmada: colors.exito,
    reprogramada: colors.advertencia,
    completada: colors.textoClaro,
    cancelada: colors.error,
  }[cita.estado] ?? colors.textoClaro

  const estadoLabel = {
    confirmada: t('estado_confirmada'),
    completada: t('estado_completada'),
    cancelada: t('estado_cancelada'),
    reprogramada: t('estado_reprogramada'),
  }[cita.estado] ?? cita.estado

  async function exportarPdf() {
    setExportando(true)
    try {
      const html = generarHtml({ cita, paciente: perfil, nombreMedico, medicoCelular, consultorio, fecha, hora, horaFin })
      const { uri } = await Print.printToFileAsync({ html, base64: false })
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Comprobante de cita',
        UTI: 'com.adobe.pdf',
      })
    } catch {
      // usuario canceló el share
    } finally {
      setExportando(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topActions}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.pdfBtn} onPress={exportarPdf} disabled={exportando}>
            {exportando
              ? <ActivityIndicator size="small" color={colors.primario} />
              : <Ionicons name="document-outline" size={18} color={colors.primario} />
            }
            <Text style={styles.pdfBtnTexto}>PDF</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.titulo}>{t('detalle_cita')}</Text>

        {/* Médico */}
        <View style={styles.medicoCard}>
          {medico?.foto_url ? (
            <Image source={{ uri: medico.foto_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPH]}>
              <Text style={styles.avatarLetra}>{(perfilMedico?.nombre ?? 'D')[0].toUpperCase()}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.medicoNombre}>{nombreMedico}</Text>
            <Text style={styles.medicoEsp}>{medico?.especialidades?.nombre}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: estadoColor + '20' }]}>
            <Text style={[styles.badgeTexto, { color: estadoColor }]}>{estadoLabel}</Text>
          </View>
        </View>

        {/* Información */}
        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>{t('info_cita')}</Text>
          <View style={styles.infoBox}>
            <FilaInfo label={t('label_fecha')} valor={fecha} icono="calendar-outline" />
            <FilaInfo label={t('label_horario')} valor={`${hora} – ${horaFin}`} icono="time-outline" />
            <FilaInfo label={t('label_motivo')} valor={cita.motivo ?? '—'} icono="document-text-outline" />
            {cita.para_otra_persona && (
              <>
                <FilaInfo label={t('label_para')} valor={cita.nombre_paciente_real ?? '—'} icono="person-outline" />
                {cita.edad_paciente && <FilaInfo label={t('label_edad')} valor={`${cita.edad_paciente} ${t('anios')}`} icono="person-outline" />}
                {cita.genero_paciente && <FilaInfo label={t('label_genero')} valor={cita.genero_paciente} icono="person-outline" />}
              </>
            )}
          </View>
        </View>

        {/* Consultorio */}
        {consultorio && (
          <View style={styles.seccion}>
            <Text style={styles.seccionTitulo}>{t('consultorio')}</Text>
            <View style={styles.consultorioCard}>
              {consultorio.nombre && <Text style={styles.consultorioNombre}>{consultorio.nombre}</Text>}
              {consultorio.direccion && (
                <View style={styles.consultorioFila}>
                  <Ionicons name="location-outline" size={14} color={colors.textoS} />
                  <Text style={styles.consultorioTexto}>
                    {consultorio.direccion}{consultorio.ciudad ? `, ${consultorio.ciudad}` : ''}
                  </Text>
                </View>
              )}
              {consultorio.telefono && (
                <View style={styles.consultorioFila}>
                  <Ionicons name="call-outline" size={14} color={colors.textoS} />
                  <Text style={styles.consultorioTexto}>{consultorio.telefono}</Text>
                </View>
              )}
            </View>
            {hasMap && (
              <View style={styles.mapWrap}>
                <MapView
                  style={styles.map}
                  initialRegion={{
                    latitude: consultorio.latitud,
                    longitude: consultorio.longitud,
                    latitudeDelta: 0.005,
                    longitudeDelta: 0.005,
                  }}
                  scrollEnabled={false}
                  zoomEnabled={false}
                  pitchEnabled={false}
                  rotateEnabled={false}
                >
                  <Marker
                    coordinate={{ latitude: consultorio.latitud, longitude: consultorio.longitud }}
                    title={consultorio.nombre ?? nombreMedico}
                    description={consultorio.direccion}
                  />
                </MapView>
                <TouchableOpacity style={styles.mapExpandBtn} onPress={() => setMapModalVisible(true)}>
                  <Ionicons name="expand-outline" size={18} color={colors.fondo} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* QR — solo confirmadas */}
        {cita.estado === 'confirmada' && (
          <View style={styles.seccion}>
            <Text style={styles.seccionTitulo}>{t('codigo_qr')}</Text>
            <View style={styles.qrCard}>
              <QRCode value={cita.id} size={160} color={colors.textoP} backgroundColor={colors.fondo} />
              <Text style={styles.qrDescripcion}>{t('qr_descripcion')}</Text>
            </View>
          </View>
        )}

        {/* Acciones */}
        {puedeChat && (
          <TouchableOpacity
            style={styles.btnChat}
            onPress={() => navigation.navigate('ChatConversacion', { cita })}
          >
            <Ionicons name="chatbubble-outline" size={18} color={colors.primario} />
            <Text style={styles.btnChatTexto}>{t('enviar_mensaje_medico')}</Text>
          </TouchableOpacity>
        )}

        {puedeReagendar && (
          <TouchableOpacity
            style={styles.btnReagendar}
            onPress={() => navigation.navigate('RescheduleAppointment', { cita })}
          >
            <Ionicons name="refresh-outline" size={18} color={colors.fondo} />
            <Text style={styles.btnReagendarTexto}>{t('reagendar_cita')}</Text>
          </TouchableOpacity>
        )}

        {puedeCanc && (
          <TouchableOpacity
            style={styles.btnCancelar}
            onPress={() => navigation.navigate('CancelAppointment', { cita })}
          >
            <Ionicons name="close-circle-outline" size={18} color={colors.error} />
            <Text style={styles.btnCancelarTexto}>{t('cancelar_cita')}</Text>
          </TouchableOpacity>
        )}

        {/* Completada: solo reseña (si no calificó); si ya calificó, nota */}
        {puedeCalificar && (
          <TouchableOpacity
            style={styles.btnCalificar}
            onPress={() => navigation.navigate('Review', { cita })}
          >
            <Ionicons name="star-outline" size={18} color={colors.fondo} />
            <Text style={styles.btnCalificarTexto}>{t('calificar_atencion')}</Text>
          </TouchableOpacity>
        )}

        {cita.estado === 'completada' && calificacion && (
          <View style={styles.notaEstado}>
            <Ionicons name="star" size={15} color={colors.advertencia} />
            <Text style={styles.notaEstadoTexto}>{calificacion.estrellas}/5 — {t('ya_calificaste')}</Text>
          </View>
        )}

        {cita.estado === 'cancelada' && (
          <View style={styles.notaEstado}>
            <Ionicons name="information-circle-outline" size={16} color={colors.textoS} />
            <Text style={styles.notaEstadoTexto}>{t('cita_cancelada_msg')}</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={mapModalVisible} animationType="slide" onRequestClose={() => setMapModalVisible(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
          <TouchableOpacity style={styles.mapModalClose} onPress={() => setMapModalVisible(false)}>
            <Ionicons name="close" size={22} color={colors.fondo} />
          </TouchableOpacity>
          {hasMap && (
            <MapView
              style={{ flex: 1 }}
              initialRegion={{
                latitude: consultorio.latitud,
                longitude: consultorio.longitud,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
              }}
              scrollEnabled={true}
              zoomEnabled={true}
              pitchEnabled={true}
              rotateEnabled={true}
            >
              <Marker
                coordinate={{ latitude: consultorio.latitud, longitude: consultorio.longitud }}
                title={consultorio.nombre ?? nombreMedico}
                description={consultorio.direccion}
              />
            </MapView>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondo },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  topActions: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 12, marginBottom: 4,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  pdfBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 10, borderWidth: 1.5, borderColor: colors.primario,
    backgroundColor: colors.primarioClaro,
  },
  pdfBtnTexto: { fontSize: 13, color: colors.primario, fontWeight: '600' },

  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP, marginBottom: 20, marginTop: 8 },

  medicoCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, borderWidth: 1, borderColor: colors.borde,
    borderRadius: 12, backgroundColor: colors.fondoGris,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: colors.borde },
  avatarPH: {
    backgroundColor: colors.primarioClaro, justifyContent: 'center',
    alignItems: 'center', borderColor: colors.primarioClaro,
  },
  avatarLetra: { fontSize: 22, fontWeight: '700', color: colors.primario },
  medicoNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  medicoEsp: { fontSize: 13, color: colors.textoS, marginTop: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  badgeTexto: { fontSize: 12, fontWeight: '600' },

  seccion: { marginTop: 24 },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP, marginBottom: 10 },
  infoBox: { borderWidth: 1, borderColor: colors.borde, borderRadius: 12, overflow: 'hidden' },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 14, paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  filaLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filaLabel: { fontSize: 14, color: colors.textoS },
  filaValor: { fontSize: 14, color: colors.textoP, fontWeight: '500', flex: 1, textAlign: 'right' },

  consultorioCard: {
    borderWidth: 1, borderColor: colors.borde, borderRadius: 12,
    padding: 14, gap: 8, marginBottom: 12,
  },
  consultorioNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP, marginBottom: 2 },
  consultorioFila: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  consultorioTexto: { fontSize: 13, color: colors.textoS, flex: 1, lineHeight: 19 },
  mapWrap: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: colors.borde },
  map: { width: '100%', height: 220 },

  qrCard: {
    borderWidth: 1, borderColor: colors.borde, borderRadius: 14,
    padding: 24, alignItems: 'center', gap: 14,
    backgroundColor: colors.fondoGris,
  },
  qrDescripcion: { fontSize: 13, color: colors.textoS, textAlign: 'center', lineHeight: 19 },

  btnChat: {
    marginTop: 24, height: 52, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.primario,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 8,
  },
  btnChatTexto: { color: colors.primario, fontSize: 15, fontWeight: '600' },

  btnReagendar: {
    marginTop: 12, height: 52, borderRadius: 12,
    backgroundColor: colors.primario,
    justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 8,
  },
  btnReagendarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },

  btnCancelar: {
    marginTop: 12, height: 52, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.error,
    justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 8,
  },
  btnCancelarTexto: { color: colors.error, fontSize: 16, fontWeight: '600' },

  btnCalificar: {
    marginTop: 24, height: 52, borderRadius: 12,
    backgroundColor: colors.advertencia,
    justifyContent: 'center', alignItems: 'center',
    flexDirection: 'row', gap: 8,
  },
  btnCalificarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },

  notaEstado: {
    marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 12, backgroundColor: colors.fondoGris,
    borderWidth: 1, borderColor: colors.borde,
  },
  notaEstadoTexto: { fontSize: 14, color: colors.textoS, fontWeight: '500' },
  mapExpandBtn: {
    position: 'absolute', bottom: 10, right: 10,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8, padding: 8,
  },
  mapModalClose: {
    position: 'absolute', top: 16, right: 16, zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 20, padding: 8,
  },
})
