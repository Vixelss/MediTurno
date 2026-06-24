import React, { useState, useCallback, useMemo } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import {
  startOfMonth, startOfWeek, addDays, addMonths, format, isSameMonth, isToday, parseISO,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { useDialog } from '../../context/DialogContext'
import { getAgendaMedico, crearBloqueo, eliminarBloqueo } from '../../services/doctor.service'

const DIAS_SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

// Colores por estado de día/slot.
const ESTADO_COLOR = {
  libre:     { fondo: colors.exito + '1E',   punto: colors.exito,     texto: colors.exito },
  cita:      { fondo: colors.primario + '1E', punto: colors.primario,  texto: colors.primario },
  bloqueado: { fondo: colors.error + '18',   punto: colors.error,     texto: colors.error },
}

const fechaKey = d => format(d, 'yyyy-MM-dd')

export default function DoctorAvailabilityScreen() {
  const { session } = useAuth()
  const dialog = useDialog()
  const [mesActual, setMesActual] = useState(() => startOfMonth(new Date()))
  const [agenda, setAgenda] = useState({ horarios: [], citas: [], bloqueos: [] })
  const [cargando, setCargando] = useState(true)
  const [diaSel, setDiaSel] = useState(() => fechaKey(new Date()))
  const [procesando, setProcesando] = useState(false)

  const cargar = useCallback(async () => {
    if (!session?.user?.id) return
    setCargando(true)
    try {
      const data = await getAgendaMedico(session.user.id, mesActual.getFullYear(), mesActual.getMonth())
      setAgenda(data)
    } catch {
      setAgenda({ horarios: [], citas: [], bloqueos: [] })
    } finally {
      setCargando(false)
    }
  }, [session, mesActual])

  useFocusEffect(useCallback(() => { cargar() }, [cargar]))

  // Índices para cálculo de estados.
  const citasSet = useMemo(() => new Set(agenda.citas.map(c => c.horario_id)), [agenda.citas])
  const horariosPorFecha = useMemo(() => {
    const m = {}
    for (const h of agenda.horarios) (m[h.fecha] ??= []).push(h)
    for (const k in m) m[k].sort((a, b) => (a.hora_inicio ?? '').localeCompare(b.hora_inicio ?? ''))
    return m
  }, [agenda.horarios])
  const bloqueosPorFecha = useMemo(() => {
    const m = {}
    for (const b of agenda.bloqueos) (m[b.fecha] ??= []).push(b)
    return m
  }, [agenda.bloqueos])

  const estadoSlot = useCallback((h) => {
    if (citasSet.has(h.id)) return 'ocupado'
    const bloqs = bloqueosPorFecha[h.fecha] ?? []
    for (const b of bloqs) {
      const diaCompleto = !b.hora_inicio || !b.hora_fin
      if (diaCompleto) return 'bloqueado'
      if (h.hora_inicio >= b.hora_inicio && h.hora_inicio < b.hora_fin) return 'bloqueado'
    }
    return h.disponible ? 'libre' : 'ocupado'
  }, [citasSet, bloqueosPorFecha])

  // Estado de color de un día (para pintar la celda del calendario).
  const colorDia = useCallback((fecha) => {
    const hs = horariosPorFecha[fecha]
    if (!hs?.length) return null
    const estados = hs.map(estadoSlot)
    const diaCompletoBloqueado = (bloqueosPorFecha[fecha] ?? []).some(b => !b.hora_inicio || !b.hora_fin)
    if (diaCompletoBloqueado || estados.every(e => e === 'bloqueado')) return 'bloqueado'
    if (estados.some(e => e === 'ocupado')) return 'cita'
    if (estados.some(e => e === 'libre')) return 'libre'
    return 'bloqueado'
  }, [horariosPorFecha, estadoSlot, bloqueosPorFecha])

  // Grilla de 6 semanas (42 días) que empieza en lunes.
  const dias = useMemo(() => {
    const inicio = startOfWeek(startOfMonth(mesActual), { weekStartsOn: 1 })
    return Array.from({ length: 42 }, (_, i) => addDays(inicio, i))
  }, [mesActual])

  const slotsDelDia = horariosPorFecha[diaSel] ?? []

  async function bloquearSlot(h) {
    setProcesando(true)
    try {
      await crearBloqueo(session.user.id, {
        fecha: h.fecha,
        horaInicio: h.hora_inicio,
        horaFin: h.hora_fin,
        motivo: 'Bloqueado por el médico',
      })
      await cargar()
    } catch (e) {
      dialog.alert('No se pudo bloquear', e.message, 'error')
    } finally {
      setProcesando(false)
    }
  }

  function confirmarBloquearSlot(h) {
    dialog.confirm({
      titulo: 'Bloquear horario',
      mensaje: `¿Bloquear las ${h.hora_inicio.slice(0, 5)} del ${format(parseISO(h.fecha), "d 'de' MMMM", { locale: es })}?`,
      tipo: 'pregunta',
      textoConfirmar: 'Bloquear',
      textoCancelar: 'Cancelar',
      onConfirm: () => bloquearSlot(h),
    })
  }

  async function desbloquearSlot(h) {
    // Buscar el bloqueo que cubre exactamente este slot.
    const bloq = (bloqueosPorFecha[h.fecha] ?? []).find(
      b => b.hora_inicio === h.hora_inicio && b.hora_fin === h.hora_fin
    )
    if (!bloq) {
      dialog.alert('No se puede desbloquear', 'Este horario está bloqueado por un rango o por todo el día. Elimínalo desde la lista de bloqueos del día.', 'advertencia')
      return
    }
    setProcesando(true)
    try {
      await eliminarBloqueo(bloq.id)
      await cargar()
    } catch (e) {
      dialog.alert('Error', e.message, 'error')
    } finally {
      setProcesando(false)
    }
  }

  function bloquearDiaCompleto() {
    const libres = slotsDelDia.filter(h => estadoSlot(h) === 'libre')
    if (!libres.length) {
      dialog.alert('Sin horarios libres', 'Este día no tiene horarios libres para bloquear.', 'advertencia')
      return
    }
    dialog.confirm({
      titulo: 'Bloquear día completo',
      mensaje: `Se bloquearán ${libres.length} horario(s) libre(s) del ${format(parseISO(diaSel), "d 'de' MMMM", { locale: es })}. Las citas ya agendadas se mantienen.`,
      tipo: 'pregunta',
      destructivo: true,
      textoConfirmar: 'Bloquear día',
      textoCancelar: 'Cancelar',
      onConfirm: async () => {
        setProcesando(true)
        try {
          for (const h of libres) {
            await crearBloqueo(session.user.id, {
              fecha: h.fecha, horaInicio: h.hora_inicio, horaFin: h.hora_fin,
              motivo: 'Día bloqueado por el médico',
            })
          }
          await cargar()
        } catch (e) {
          dialog.alert('Error', e.message, 'error')
        } finally {
          setProcesando(false)
        }
      },
    })
  }

  const tituloMes = format(mesActual, "MMMM yyyy", { locale: es })
  const fechaSelLabel = format(parseISO(diaSel), "EEEE d 'de' MMMM", { locale: es })
  const hayLibresDia = slotsDelDia.some(h => estadoSlot(h) === 'libre')

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.titulo}>Mi agenda</Text>
          <Text style={styles.subtitulo}>Toca un día para ver y bloquear horarios</Text>
        </View>

        {/* Navegación de mes */}
        <View style={styles.mesNav}>
          <TouchableOpacity style={styles.mesBtn} onPress={() => setMesActual(m => addMonths(m, -1))}>
            <Ionicons name="chevron-back" size={20} color={colors.primario} />
          </TouchableOpacity>
          <Text style={styles.mesTexto}>{tituloMes.charAt(0).toUpperCase() + tituloMes.slice(1)}</Text>
          <TouchableOpacity style={styles.mesBtn} onPress={() => setMesActual(m => addMonths(m, 1))}>
            <Ionicons name="chevron-forward" size={20} color={colors.primario} />
          </TouchableOpacity>
        </View>

        {/* Calendario */}
        <View style={styles.calendarioCard}>
          <View style={styles.semanaFila}>
            {DIAS_SEMANA.map((d, i) => (
              <Text key={i} style={styles.semanaLabel}>{d}</Text>
            ))}
          </View>

          {cargando ? (
            <ActivityIndicator color={colors.primario} style={{ marginVertical: 40 }} />
          ) : (
            <View style={styles.grid}>
              {dias.map((dia, i) => {
                const key = fechaKey(dia)
                const delMes = isSameMonth(dia, mesActual)
                const estado = colorDia(key)
                const conf = estado ? ESTADO_COLOR[estado] : null
                const seleccionado = key === diaSel
                const hoy = isToday(dia)
                return (
                  <TouchableOpacity
                    key={i}
                    style={styles.celdaWrap}
                    onPress={() => setDiaSel(key)}
                    activeOpacity={0.7}
                  >
                    <View style={[
                      styles.celda,
                      conf && { backgroundColor: conf.fondo },
                      seleccionado && styles.celdaSel,
                      hoy && !seleccionado && styles.celdaHoy,
                    ]}>
                      <Text style={[
                        styles.celdaNum,
                        !delMes && styles.celdaNumFuera,
                        seleccionado && styles.celdaNumSel,
                      ]}>
                        {format(dia, 'd')}
                      </Text>
                      {conf && <View style={[styles.celdaPunto, { backgroundColor: seleccionado ? colors.fondo : conf.punto }]} />}
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>

        {/* Leyenda */}
        <View style={styles.leyenda}>
          <Leyenda color={colors.exito} texto="Disponible" />
          <Leyenda color={colors.primario} texto="Con citas" />
          <Leyenda color={colors.error} texto="Bloqueado" />
        </View>

        {/* Detalle del día seleccionado */}
        <View style={styles.diaDetalle}>
          <View style={styles.diaDetalleHeader}>
            <Text style={styles.diaDetalleTitulo}>
              {fechaSelLabel.charAt(0).toUpperCase() + fechaSelLabel.slice(1)}
            </Text>
            {hayLibresDia && (
              <TouchableOpacity onPress={bloquearDiaCompleto} disabled={procesando} style={styles.bloquearDiaBtn}>
                <Ionicons name="ban-outline" size={14} color={colors.error} />
                <Text style={styles.bloquearDiaTexto}>Bloquear día</Text>
              </TouchableOpacity>
            )}
          </View>

          {slotsDelDia.length === 0 ? (
            <View style={styles.sinSlots}>
              <Ionicons name="moon-outline" size={28} color={colors.textoClaro} />
              <Text style={styles.sinSlotsTexto}>El médico no atiende este día</Text>
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              {slotsDelDia.map(h => {
                const estado = estadoSlot(h)
                return (
                  <SlotRow
                    key={h.id}
                    hora={h.hora_inicio.slice(0, 5)}
                    horaFin={h.hora_fin?.slice(0, 5)}
                    estado={estado}
                    procesando={procesando}
                    onBloquear={() => confirmarBloquearSlot(h)}
                    onDesbloquear={() => desbloquearSlot(h)}
                  />
                )
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function Leyenda({ color, texto }) {
  return (
    <View style={styles.leyendaItem}>
      <View style={[styles.leyendaPunto, { backgroundColor: color }]} />
      <Text style={styles.leyendaTexto}>{texto}</Text>
    </View>
  )
}

function SlotRow({ hora, horaFin, estado, procesando, onBloquear, onDesbloquear }) {
  const config = {
    libre:     { label: 'Libre',    color: colors.exito,     icono: 'checkmark-circle-outline' },
    ocupado:   { label: 'Ocupado',  color: colors.primario,  icono: 'person-circle-outline' },
    bloqueado: { label: 'Bloqueado', color: colors.error,    icono: 'ban-outline' },
  }[estado] ?? { label: estado, color: colors.textoClaro, icono: 'ellipse-outline' }

  return (
    <View style={styles.slotRow}>
      <View style={styles.slotHoraWrap}>
        <Ionicons name="time-outline" size={15} color={colors.textoS} />
        <Text style={styles.slotHora}>{hora}{horaFin ? ` – ${horaFin}` : ''}</Text>
      </View>

      <View style={[styles.slotPill, { backgroundColor: config.color + '18' }]}>
        <Ionicons name={config.icono} size={12} color={config.color} />
        <Text style={[styles.slotPillTexto, { color: config.color }]}>{config.label}</Text>
      </View>

      {estado === 'libre' && (
        <TouchableOpacity style={styles.slotAccion} onPress={onBloquear} disabled={procesando}>
          <Ionicons name="lock-closed-outline" size={16} color={colors.error} />
        </TouchableOpacity>
      )}
      {estado === 'bloqueado' && (
        <TouchableOpacity style={styles.slotAccion} onPress={onDesbloquear} disabled={procesando}>
          <Ionicons name="lock-open-outline" size={16} color={colors.exito} />
        </TouchableOpacity>
      )}
      {estado === 'ocupado' && <View style={styles.slotAccion} />}
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },
  scroll: { paddingBottom: 32 },

  header: {
    paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14,
    backgroundColor: colors.fondo, borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  titulo: { fontSize: 22, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 13, color: colors.textoS, marginTop: 1 },

  mesNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  mesBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  mesTexto: { fontSize: 17, fontWeight: '700', color: colors.textoP },

  calendarioCard: {
    marginHorizontal: 16, backgroundColor: colors.fondo, borderRadius: 16,
    borderWidth: 1, borderColor: colors.borde, padding: 12,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  semanaFila: { flexDirection: 'row', marginBottom: 6 },
  semanaLabel: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '700', color: colors.textoClaro },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  celdaWrap: { width: `${100 / 7}%`, padding: 2 },
  celda: {
    aspectRatio: 1, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center', gap: 3,
  },
  celdaSel: { backgroundColor: colors.primario },
  celdaHoy: { borderWidth: 1.5, borderColor: colors.primario },
  celdaNum: { fontSize: 14, fontWeight: '600', color: colors.textoP },
  celdaNumFuera: { color: colors.borde },
  celdaNumSel: { color: colors.fondo, fontWeight: '700' },
  celdaPunto: { width: 5, height: 5, borderRadius: 3 },

  leyenda: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingVertical: 16 },
  leyendaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  leyendaPunto: { width: 9, height: 9, borderRadius: 5 },
  leyendaTexto: { fontSize: 12, color: colors.textoS, fontWeight: '500' },

  diaDetalle: {
    marginHorizontal: 16, marginTop: 4, backgroundColor: colors.fondo,
    borderRadius: 16, borderWidth: 1, borderColor: colors.borde, padding: 16,
  },
  diaDetalleHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14,
  },
  diaDetalleTitulo: { fontSize: 15, fontWeight: '700', color: colors.textoP, flex: 1 },
  bloquearDiaBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
    backgroundColor: colors.error + '12',
  },
  bloquearDiaTexto: { fontSize: 12, color: colors.error, fontWeight: '600' },

  sinSlots: { alignItems: 'center', paddingVertical: 28, gap: 8 },
  sinSlotsTexto: { fontSize: 14, color: colors.textoClaro },

  slotRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 10, paddingHorizontal: 12,
    borderWidth: 1, borderColor: colors.borde, borderRadius: 10,
    backgroundColor: colors.fondoGris,
  },
  slotHoraWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  slotHora: { fontSize: 14, fontWeight: '600', color: colors.textoP },
  slotPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20,
  },
  slotPillTexto: { fontSize: 11, fontWeight: '700' },
  slotAccion: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
})
