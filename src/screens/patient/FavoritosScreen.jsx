import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Image, RefreshControl, Animated,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { colors } from '../../constants/colors'
import { useAuth } from '../../context/AuthContext'
import { getFavoritos, toggleFavorito } from '../../services/favorites.service'

function Estrellas({ valor }) {
  const llenas = Math.round(valor)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <Ionicons key={i} name={i <= llenas ? 'star' : 'star-outline'} size={11}
          color={i <= llenas ? colors.advertencia : colors.borde} />
      ))}
      <Text style={{ color: colors.textoS, fontSize: 11, marginLeft: 2, fontWeight: '600' }}>
        {Number(valor).toFixed(1)}
      </Text>
    </View>
  )
}

function FavCard({ fav, onVerPerfil, onQuitarFav, t }) {
  const med = fav.medicos
  if (!med) return null
  const nombre = `Dr${med.genero === 'femenino' ? 'a' : ''}. ${med.perfil?.nombre ?? ''} ${med.perfil?.apellido ?? ''}`
  const precio = med.consultorio?.precio_consulta

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        {med.foto_url ? (
          <Image source={{ uri: med.foto_url }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPH]}>
            <Text style={styles.avatarLetra}>{(med.perfil?.nombre ?? 'D')[0].toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.cardInfo}>
          <View style={styles.nombreFila}>
            <Text style={styles.cardNombre} numberOfLines={1}>{nombre}</Text>
            {med.verificado && (
              <Ionicons name="checkmark-circle" size={15} color={colors.primario} />
            )}
          </View>
          <Text style={styles.cardEsp}>{med.especialidades?.nombre}</Text>
          <Estrellas valor={med.calificacion_promedio ?? 0} />
          {precio != null && (
            <View style={styles.precioFila}>
              <Ionicons name="cash-outline" size={12} color={colors.textoClaro} />
              <Text style={styles.precioTexto}>${precio} {t('por_consulta')}</Text>
            </View>
          )}
        </View>
        <TouchableOpacity
          style={styles.heartBtn}
          onPress={() => onQuitarFav(fav)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="heart" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.btnPerfil} onPress={() => onVerPerfil(fav)} activeOpacity={0.85}>
        <Ionicons name="person-outline" size={15} color={colors.primario} />
        <Text style={styles.btnPerfilTexto}>{t('ver_perfil')}</Text>
      </TouchableOpacity>
    </View>
  )
}

export default function FavoritosScreen({ navigation }) {
  const { session } = useAuth()
  const { t } = useTranslation()
  const [favoritos, setFavoritos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const cargar = useCallback(async (isRefresh = false) => {
    if (!session?.user?.id) return
    if (isRefresh) setRefreshing(true)
    else setCargando(true)
    try {
      const data = await getFavoritos(session.user.id)
      setFavoritos(data)
    } catch {
      setFavoritos([])
    } finally {
      setCargando(false)
      setRefreshing(false)
    }
  }, [session])

  useEffect(() => { cargar() }, [cargar])

  async function handleQuitarFav(fav) {
    setFavoritos(prev => prev.filter(f => f.id !== fav.id))
    await toggleFavorito(session.user.id, fav.medico_id).catch(() => cargar())
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.primario} />
        </TouchableOpacity>
        <View>
          <Text style={styles.titulo}>{t('mis_favoritos')}</Text>
          <Text style={styles.subtitulo}>
            {favoritos.length} {favoritos.length !== 1 ? t('medico_plural') : t('medico_singular')} {favoritos.length !== 1 ? t('guardado_plur') : t('guardado_sing')}
          </Text>
        </View>
      </View>

      <FlatList
        data={favoritos}
        keyExtractor={f => f.id}
        contentContainerStyle={styles.lista}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => cargar(true)}
            tintColor={colors.primario}
            colors={[colors.primario]}
          />
        }
        ListEmptyComponent={
          !cargando ? (
            <View style={styles.vacio}>
              <Ionicons name="heart-outline" size={52} color={colors.textoClaro} />
              <Text style={styles.vacioTitulo}>{t('sin_favoritos')}</Text>
              <Text style={styles.vacioSub}>{t('favoritos_vacio_sub')}</Text>
              <TouchableOpacity
                style={styles.btnBuscar}
                onPress={() => navigation.navigate('SearchDoctors')}
              >
                <Text style={styles.btnBuscarTexto}>{t('buscar_medicos')}</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <FavCard
            fav={item}
            t={t}
            onVerPerfil={f => navigation.navigate('DoctorProfile', { medicoId: f.medico_id })}
            onQuitarFav={handleQuitarFav}
          />
        )}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14,
    backgroundColor: colors.fondo,
    borderBottomWidth: 1, borderBottomColor: colors.borde,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center', alignItems: 'center',
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP },
  subtitulo: { fontSize: 13, color: colors.textoS, marginTop: 1 },

  lista: { padding: 16, gap: 12 },

  card: {
    backgroundColor: colors.fondo, borderRadius: 12,
    borderWidth: 1, borderColor: colors.borde, padding: 16, gap: 14,
    shadowColor: colors.textoP, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  avatar: {
    width: 60, height: 60, borderRadius: 30,
    borderWidth: 2, borderColor: colors.borde,
  },
  avatarPH: {
    backgroundColor: colors.primarioClaro, justifyContent: 'center',
    alignItems: 'center', borderColor: colors.primarioClaro,
  },
  avatarLetra: { fontSize: 22, fontWeight: '700', color: colors.primario },
  cardInfo: { flex: 1, gap: 4 },
  nombreFila: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cardNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP, flex: 1 },
  cardEsp: { fontSize: 13, color: colors.textoS },
  precioFila: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  precioTexto: { fontSize: 12, color: colors.textoClaro },
  heartBtn: { padding: 4 },

  btnPerfil: {
    height: 42, borderRadius: 10, borderWidth: 1.5, borderColor: colors.primario,
    alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 6, backgroundColor: colors.primarioClaro,
  },
  btnPerfilTexto: { color: colors.primario, fontSize: 14, fontWeight: '600' },

  vacio: { alignItems: 'center', paddingTop: 60, gap: 10 },
  vacioTitulo: { fontSize: 17, fontWeight: '600', color: colors.textoP, marginTop: 4 },
  vacioSub: { fontSize: 14, color: colors.textoS, textAlign: 'center' },
  btnBuscar: {
    marginTop: 8, paddingVertical: 10, paddingHorizontal: 24,
    backgroundColor: colors.primario, borderRadius: 10,
  },
  btnBuscarTexto: { color: colors.fondo, fontSize: 14, fontWeight: '600' },
})
