import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Image, Dimensions, Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import MapView, { Marker } from 'react-native-maps'
import { Ionicons } from '@expo/vector-icons'
import { format, parseISO } from 'date-fns'
import { colors } from '../../constants/colors'
import { getMedicoById } from '../../services/doctors.service'
import { getDateLocale } from '../../i18n'
import { getCalificacionesMedico } from '../../services/reviews.service'
import { isFavorito, toggleFavorito } from '../../services/favorites.service'
import { useAuth } from '../../context/AuthContext'
import { useTranslation } from 'react-i18next'

const { width } = Dimensions.get('window')

function Estrellas({ valor, size = 16 }) {
  const llenas = Math.round(valor)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <Ionicons
          key={i}
          name={i <= llenas ? 'star' : 'star-outline'}
          size={size}
          color={i <= llenas ? colors.advertencia : colors.borde}
        />
      ))}
      <Text style={{ color: colors.textoS, fontSize: size - 2, marginLeft: 5, fontWeight: '600' }}>
        {Number(valor).toFixed(1)}
      </Text>
    </View>
  )
}

function StarRow({ valor, size = 14 }) {
  const llenas = Math.round(valor)
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <Ionicons
          key={i}
          name={i <= llenas ? 'star' : 'star-outline'}
          size={size}
          color={i <= llenas ? colors.advertencia : colors.borde}
        />
      ))}
    </View>
  )
}

function SeccionTitulo({ icono, texto }) {
  return (
    <View style={styles.seccionHeader}>
      <Ionicons name={icono} size={17} color={colors.primario} />
      <Text style={styles.seccionTitulo}>{texto}</Text>
    </View>
  )
}

function InfoFila({ label, valor, icono }) {
  return (
    <View style={styles.infoFila}>
      <View style={styles.infoLabelWrap}>
        {icono && <Ionicons name={icono} size={14} color={colors.textoS} />}
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValor}>{valor}</Text>
    </View>
  )
}

function ReviewCard({ reseña }) {
  const nombre = reseña.paciente
    ? `${reseña.paciente.nombre} ${reseña.paciente.apellido?.charAt(0)}.`
    : 'Paciente'
  const fecha = reseña.created_at
    ? format(parseISO(reseña.created_at), "d MMM yyyy", { locale: getDateLocale() })
    : ''
  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewTop}>
        <View style={styles.reviewAvatar}>
          <Text style={styles.reviewAvatarLetra}>{nombre[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.reviewNombre}>{nombre}</Text>
          <Text style={styles.reviewFecha}>{fecha}</Text>
        </View>
        <StarRow valor={reseña.estrellas} />
      </View>
      {reseña.comentario ? (
        <Text style={styles.reviewComentario}>{reseña.comentario}</Text>
      ) : null}
    </View>
  )
}

export default function DoctorProfileScreen({ route, navigation }) {
  const { medicoId, medico: medicoProp } = route.params ?? {}
  const { session } = useAuth()
  const { t } = useTranslation()
  const [medico, setMedico] = useState(null)
  const [reviews, setReviews] = useState([])
  const [esFav, setEsFav] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [verTodasReviews, setVerTodasReviews] = useState(false)
  const [mapModalVisible, setMapModalVisible] = useState(false)

  const id = medicoId ?? medicoProp?.id

  const cargar = useCallback(async () => {
    if (!id) return
    setCargando(true)
    try {
      const [medicoData, reviewsData, favData] = await Promise.all([
        getMedicoById(id),
        getCalificacionesMedico(id),
        session?.user?.id ? isFavorito(session.user.id, id) : false,
      ])
      setMedico(medicoData)
      setReviews(reviewsData)
      setEsFav(favData)
    } catch {
      // pass
    } finally {
      setCargando(false)
    }
  }, [id, session])

  useEffect(() => { cargar() }, [cargar])

  async function handleToggleFav() {
    if (!session?.user?.id || toggling) return
    setToggling(true)
    try {
      const nuevo = await toggleFavorito(session.user.id, id)
      setEsFav(nuevo)
    } catch {
      // pass
    } finally {
      setToggling(false)
    }
  }

  if (cargando) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primario} size="large" />
        </View>
      </SafeAreaView>
    )
  }

  if (!medico) {
    return (
      <SafeAreaView style={styles.safe}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, { margin: 20 }]}>
          <Ionicons name="arrow-back" size={22} color={colors.primario} />
        </TouchableOpacity>
        <View style={styles.center}>
          <Text style={{ color: colors.textoS }}>No se encontró el médico.</Text>
        </View>
      </SafeAreaView>
    )
  }

  const nombre = `Dr${medico.genero === 'femenino' ? 'a' : ''}. ${medico.perfil?.nombre ?? ''} ${medico.perfil?.apellido ?? ''}`
  const consultorio = medico.consultorio
  const hasMap = consultorio?.latitud && consultorio?.longitud
  const reviewsMostrar = verTodasReviews ? reviews : reviews.slice(0, 3)

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Back + Favorito */}
        <View style={styles.topActions}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.primario} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.favBtn}
            onPress={handleToggleFav}
            disabled={toggling}
            activeOpacity={0.7}
          >
            <Ionicons
              name={esFav ? 'heart' : 'heart-outline'}
              size={22}
              color={esFav ? colors.error : colors.textoS}
            />
          </TouchableOpacity>
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.avatarContainer}>
            {medico.foto_url ? (
              <Image source={{ uri: medico.foto_url }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={styles.avatarLetra}>{(medico.perfil?.nombre ?? 'D')[0].toUpperCase()}</Text>
              </View>
            )}
            {medico.verificado && (
              <View style={styles.verificadoBadge}>
                <Ionicons name="checkmark-circle" size={22} color={colors.primario} />
              </View>
            )}
          </View>

          <Text style={styles.nombre}>{nombre}</Text>
          <Text style={styles.especialidad}>{medico.especialidades?.nombre}</Text>

          {medico.verificado && (
            <View style={styles.verificadoPill}>
              <Ionicons name="shield-checkmark-outline" size={13} color={colors.primario} />
              <Text style={styles.verificadoPillTexto}>{t('medico_verificado')}</Text>
            </View>
          )}

          <Estrellas valor={medico.calificacion_promedio ?? 0} />

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValor}>{medico.anios_experiencia}</Text>
              <Text style={styles.statLabel}>{t('stat_anios_exp')}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValor}>{reviews.length}</Text>
              <Text style={styles.statLabel}>{t('stat_resenas')}</Text>
            </View>
            {consultorio?.precio_consulta != null && (
              <>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValor}>${consultorio.precio_consulta}</Text>
                  <Text style={styles.statLabel}>{t('stat_consulta')}</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Descripción */}
        {medico.descripcion ? (
          <View style={styles.seccion}>
            <SeccionTitulo icono="information-circle-outline" texto={t('sobre_el_medico')} />
            <Text style={styles.descripcion}>{medico.descripcion}</Text>
          </View>
        ) : null}

        {/* Trayectoria */}
        {medico.trayectoria ? (
          <View style={styles.seccion}>
            <SeccionTitulo icono="school-outline" texto={t('trayectoria')} />
            <Text style={styles.descripcion}>{medico.trayectoria}</Text>
          </View>
        ) : null}

        {/* Info clínica */}
        <View style={styles.seccion}>
          <SeccionTitulo icono="calendar-outline" texto={t('horario_atencion')} />
          <View style={styles.infoBox}>
            <InfoFila label={t('dias_label')} valor={medico.dias_atencion ?? '—'} icono="calendar-outline" />
            <InfoFila
              label={t('horario_label')}
              valor={`${medico.hora_inicio?.slice(0, 5) ?? '—'} – ${medico.hora_fin?.slice(0, 5) ?? '—'}`}
              icono="time-outline"
            />
          </View>
        </View>

        {/* Consultorio */}
        {consultorio && (
          <View style={styles.seccion}>
            <SeccionTitulo icono="business-outline" texto={t('consultorio')} />
            <View style={styles.consultorioCard}>
              {consultorio.nombre && (
                <Text style={styles.consultorioNombre}>{consultorio.nombre}</Text>
              )}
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
                    title={consultorio.nombre ?? nombre}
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

        {/* Reseñas */}
        <View style={styles.seccion}>
          <View style={styles.reviewsHeaderRow}>
            <SeccionTitulo icono="chatbubbles-outline" texto={t('resenas')} />
            {reviews.length > 3 && (
              <TouchableOpacity onPress={() => setVerTodasReviews(v => !v)}>
                <Text style={styles.verTodasTexto}>
                  {verTodasReviews ? t('ver_menos') : `${t('ver_todas')} (${reviews.length})`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          {reviews.length === 0 ? (
            <View style={styles.sinReviews}>
              <Ionicons name="chatbubble-ellipses-outline" size={32} color={colors.textoClaro} />
              <Text style={styles.sinReviewsTexto}>{t('sin_resenas')}</Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {reviewsMostrar.map(r => <ReviewCard key={r.id} reseña={r} />)}
            </View>
          )}
        </View>

        {/* Espacio para botón sticky */}
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Botón agendar sticky */}
      <View style={styles.stickyBottom}>
        <TouchableOpacity
          style={styles.btnAgendar}
          onPress={() => navigation.navigate('BookAppointment', { medico })}
          activeOpacity={0.88}
        >
          <Ionicons name="calendar-outline" size={18} color={colors.fondo} />
          <Text style={styles.btnAgendarTexto}>{t('agendar_cita')}</Text>
        </TouchableOpacity>
      </View>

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
                title={consultorio.nombre ?? nombre}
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
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { paddingBottom: 16 },

  topActions: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  favBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.fondoGris,
    borderWidth: 1, borderColor: colors.borde,
    justifyContent: 'center', alignItems: 'center',
  },

  hero: { alignItems: 'center', paddingHorizontal: 20, paddingBottom: 24, gap: 8 },
  avatarContainer: { position: 'relative', marginBottom: 4 },
  avatar: {
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 3, borderColor: colors.borde,
  },
  avatarPlaceholder: {
    backgroundColor: colors.primarioClaro, justifyContent: 'center',
    alignItems: 'center', borderColor: colors.primarioClaro,
  },
  avatarLetra: { fontSize: 38, fontWeight: '700', color: colors.primario },
  verificadoBadge: {
    position: 'absolute', bottom: -2, right: -2,
    backgroundColor: colors.fondo, borderRadius: 14, padding: 2,
  },
  nombre: { fontSize: 20, fontWeight: '700', color: colors.textoP, textAlign: 'center' },
  especialidad: { fontSize: 14, color: colors.textoS },
  verificadoPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.primarioClaro, paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 20,
  },
  verificadoPillTexto: { fontSize: 12, color: colors.primario, fontWeight: '600' },

  statsRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.fondoGris, borderRadius: 14, padding: 16,
    marginTop: 8, borderWidth: 1, borderColor: colors.borde, alignSelf: 'stretch',
  },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statValor: { fontSize: 17, fontWeight: '700', color: colors.textoP },
  statLabel: { fontSize: 11, color: colors.textoClaro },
  statDivider: { width: 1, height: 28, backgroundColor: colors.borde },

  seccion: { paddingHorizontal: 20, paddingTop: 20 },
  seccionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 12,
  },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colors.textoP },
  descripcion: { fontSize: 14, color: colors.textoS, lineHeight: 22 },

  infoBox: { borderWidth: 1, borderColor: colors.borde, borderRadius: 12, overflow: 'hidden' },
  infoFila: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  infoLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoLabel: { fontSize: 14, color: colors.textoS },
  infoValor: { fontSize: 14, color: colors.textoP, fontWeight: '500' },

  consultorioCard: {
    borderWidth: 1, borderColor: colors.borde, borderRadius: 12,
    padding: 14, gap: 8, marginBottom: 12,
  },
  consultorioNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP, marginBottom: 2 },
  consultorioFila: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  consultorioTexto: { fontSize: 13, color: colors.textoS, flex: 1, lineHeight: 19 },

  mapWrap: {
    borderRadius: 12, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.borde,
  },
  map: { width: '100%', height: 220 },

  reviewsHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 12,
  },
  verTodasTexto: { fontSize: 13, color: colors.primario, fontWeight: '600' },
  reviewCard: {
    backgroundColor: colors.fondoGris, borderRadius: 12,
    borderWidth: 1, borderColor: colors.borde, padding: 14, gap: 8,
  },
  reviewTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reviewAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  reviewAvatarLetra: { fontSize: 14, fontWeight: '700', color: colors.primario },
  reviewNombre: { fontSize: 13, fontWeight: '600', color: colors.textoP },
  reviewFecha: { fontSize: 11, color: colors.textoClaro, marginTop: 1 },
  reviewComentario: { fontSize: 13, color: colors.textoS, lineHeight: 19 },
  sinReviews: { alignItems: 'center', paddingVertical: 24, gap: 6 },
  sinReviewsTexto: { fontSize: 14, color: colors.textoClaro },

  stickyBottom: {
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: colors.fondo,
    borderTopWidth: 1, borderTopColor: colors.borde,
  },
  btnAgendar: {
    height: 52, backgroundColor: colors.primario, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8,
  },
  btnAgendarTexto: { color: colors.fondo, fontSize: 16, fontWeight: '600' },
  mapExpandBtn: {
    position: 'absolute', bottom: 10, right: 10,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8, padding: 8,
  },
  mapModalClose: {
    position: 'absolute', top: 16, right: 16, zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 20, padding: 8,
  },
})
