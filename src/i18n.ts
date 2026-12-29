import dayjs from 'dayjs'
import 'dayjs/locale/es'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import eng from '@/locales/eng.json'
import spa from '@/locales/spa.json'
import type { Language } from './types'

// The texts travel inside the app: with no signal there is no file to fetch, and a screen never
// flashes raw keys. Keys are type-checked against the Spanish file.
declare module 'i18next' {
	interface CustomTypeOptions {
		resources: { translation: typeof spa }
	}
}

const LANGUAGE_KEY = 'language'

const initialLanguage = (): Language => {
	const saved = localStorage.getItem(LANGUAGE_KEY)
	if (saved === 'spa' || saved === 'eng') return saved
	return navigator.language.toLowerCase().startsWith('en') ? 'eng' : 'spa'
}

const syncLanguage = (language: string) => {
	const english = language === 'eng'
	dayjs.locale(english ? 'en' : 'es')
	document.documentElement.lang = english ? 'en' : 'es'
	localStorage.setItem(LANGUAGE_KEY, language)
}

i18n.on('languageChanged', syncLanguage)
i18n.use(initReactI18next).init({
	resources: { spa: { translation: spa }, eng: { translation: eng } },
	lng: initialLanguage(),
	fallbackLng: 'spa',
	interpolation: { escapeValue: false },
})

export default i18n
