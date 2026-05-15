import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, ScrollView, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'
import { getMedicos, getEspecialidades } from '../../services/doctors.service'

function Estrellas({ valor }) {
  return (
    <Text style={{ color: colors.advertencia, fontSize: 13 }}>
      {'★'.repeat(Math.round(valor))}{'☆'.repeat(5 - Math.round(valor))}
      <Text style={{ color: colors.textoS }}> {Number(valor).toFixed(1)}</Text>
    </Text>
  )
}

function DoctorCard({ medico, onAgendar }) {
  const nombre = `Dr${medico.genero === 'femenino' ? 'a' : ''}. ${medico.perfil?.nombre ?? ''} ${medico.perfil?.apellido ?? ''}`
  return (
    <View style={styles.card}>
      <View style={styles.cardTopFila}>
        {medico.foto_url ? (
          <Image source={{ uri: medico.foto_url }} style={styles.cardAvatar} />
        ) : (
          <View style={[styles.cardAvatar, styles.cardAvatarPlaceholder]}>
            <Text style={styles.avatarLetra}>
              {(medico.perfil?.nombre ?? 'D')[0].toUpperCase()}
            </Text>
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardNombre}>{nombre}</Text>
          <Text style={styles.cardEsp}>{medico.especialidades?.nombre}</Text>
          <Estrellas valor={medico.calificacion_promedio ?? 0} />
          <Text style={styles.cardExp}>{medico.anios_experiencia} años de experiencia</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.btnAgendar} onPress={() => onAgendar(medico)}>
        <Text style={styles.btnAgendarTexto}>Agendar cita</Text>
      </TouchableOpacity>
    </View>
  )
}

export default function SearchDoctorsScreen({ navigation }) {
  const [medicos, setMedicos] = useState([])
  const [especialidades, setEspecialidades] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [espSeleccionada, setEspSeleccionada] = useState(null)
  const [generoSeleccionado, setGeneroSeleccionado] = useState(null)

  useEffect(() => {
    getEspecialidades().then(setEspecialidades).catch(() => {})
  }, [])

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const data = await getMedicos({
        especialidad_id: espSeleccionada,
        genero: generoSeleccionado,
        nombre: busqueda.trim() || undefined,
      })
      setMedicos(data)
    } catch (e) {
      setMedicos([])
    } finally {
      setCargando(false)
    }
  }, [espSeleccionada, generoSeleccionado, busqueda])

  useEffect(() => { cargar() }, [cargar])

  function limpiar() {
    setBusqueda('')
    setEspSeleccionada(null)
    setGeneroSeleccionado(null)
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Doctores</Text>
      </View>

      <View style={styles.searchBox}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nombre..."
          placeholderTextColor={colors.textoClaro}
          value={busqueda}
          onChangeText={setBusqueda}
          returnKeyType="search"
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipsScroll}
      >
        <TouchableOpacity
          style={[styles.chip, !espSeleccionada && styles.chipActivo]}
          onPress={() => setEspSeleccionada(null)}
        >
          <Text style={[styles.chipTexto, !espSeleccionada && styles.chipTextoActivo]}>Todas</Text>
        </TouchableOpacity>
        {especialidades.map(e => (
          <TouchableOpacity
            key={e.id}
            style={[styles.chip, espSeleccionada === e.id && styles.chipActivo]}
            onPress={() => setEspSeleccionada(espSeleccionada === e.id ? null : e.id)}
          >
            <Text style={[styles.chipTexto, espSeleccionada === e.id && styles.chipTextoActivo]}>
              {e.nombre}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.generoFila}>
        {[null, 'masculino', 'femenino'].map(g => (
          <TouchableOpacity
            key={String(g)}
            style={[styles.generoBtn, generoSeleccionado === g && styles.generoBtnActivo]}
            onPress={() => setGeneroSeleccionado(g)}
          >
            <Text style={[styles.generoBtnTexto, generoSeleccionado === g && styles.generoBtnTextoActivo]}>
              {g === null ? 'Todos' : g === 'masculino' ? 'Hombre' : 'Mujer'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {cargando ? (
        <ActivityIndicator style={{ flex: 1 }} color={colors.primario} size="large" />
      ) : (
        <FlatList
          data={medicos}
          keyExtractor={m => m.id}
          contentContainerStyle={styles.lista}
          ListEmptyComponent={
            <View style={styles.vacio}>
              <Text style={styles.vacioTexto}>No se encontraron médicos</Text>
              <TouchableOpacity onPress={limpiar}>
                <Text style={styles.limpiarLink}>Limpiar filtros</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <DoctorCard
              medico={item}
              onAgendar={m => navigation.navigate('BookAppointment', { medico: m })}
            />
          )}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.fondoGris },

  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: colors.fondo,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
  },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.textoP },

  searchBox: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.fondo,
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.textoP,
    backgroundColor: colors.fondoGris,
  },

  chipsScroll: { flexGrow: 0, backgroundColor: colors.fondo, height: 48 },
  chips: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.fondo,
    height: 32,
    justifyContent: 'center',
    marginRight: 8,
  },
  chipActivo: { backgroundColor: colors.primario, borderColor: colors.primario },
  chipTexto: { fontSize: 13, color: colors.textoS },
  chipTextoActivo: { color: colors.fondo, fontWeight: '600' },

  generoFila: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 10,
    paddingTop: 4,
    backgroundColor: colors.fondo,
  },

  generoBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.fondo,
    alignItems: 'center',
  },
  generoBtnActivo: { backgroundColor: colors.primarioClaro, borderColor: colors.primario },
  generoBtnTexto: { fontSize: 13, color: colors.textoS },
  generoBtnTextoActivo: { color: colors.primario, fontWeight: '600' },

  lista: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 12 },

  card: {
    backgroundColor: colors.fondo,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 14,
    gap: 12,
  },
  cardTopFila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  cardAvatar: { width: 52, height: 52, borderRadius: 26 },
  cardAvatarPlaceholder: {
    backgroundColor: colors.primarioClaro,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetra: { fontSize: 20, fontWeight: '700', color: colors.primario },
  cardInfo: { flex: 1, gap: 2 },
  cardNombre: { fontSize: 15, fontWeight: '700', color: colors.textoP },
  cardEsp: { fontSize: 13, color: colors.textoS, marginBottom: 2 },
  cardExp: { fontSize: 12, color: colors.textoClaro, marginTop: 2 },

  btnAgendar: {
    backgroundColor: colors.primario,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  btnAgendarTexto: { color: colors.fondo, fontSize: 14, fontWeight: '600' },

  vacio: { alignItems: 'center', paddingTop: 60, gap: 12 },
  vacioTexto: { fontSize: 15, color: colors.textoS },
  limpiarLink: { fontSize: 14, color: colors.primario, fontWeight: '600' },
})