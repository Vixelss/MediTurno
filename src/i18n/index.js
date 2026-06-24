import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { es as esLocale, enUS } from 'date-fns/locale'
import es from './es'
import en from './en'

i18n
  .use(initReactI18next)
  .init({
    compatibilityJSON: 'v4',
    resources: {
      es: { translation: es },
      en: { translation: en },
    },
    lng: 'es',
    fallbackLng: 'es',
    interpolation: { escapeValue: false },
  })

export async function loadLanguage() {
  try {
    const lang = await AsyncStorage.getItem('@mediturno_lang')
    if (lang && (lang === 'es' || lang === 'en')) {
      await i18n.changeLanguage(lang)
    }
  } catch {
    // use default
  }
}

export async function setLanguage(lang) {
  await i18n.changeLanguage(lang)
  try {
    await AsyncStorage.setItem('@mediturno_lang', lang)
  } catch {}
}

// Devuelve el locale de date-fns correspondiente al idioma activo,
// para que las fechas (días, meses) se formateen en el idioma seleccionado.
export function getDateLocale() {
  return i18n.language === 'en' ? enUS : esLocale
}

export default i18n
