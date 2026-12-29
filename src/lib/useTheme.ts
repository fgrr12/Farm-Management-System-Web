import { useSyncExternalStore } from 'react'

export type Theme = 'auto' | 'light' | 'dark'

const KEY = 'theme'
const dark = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

const read = (): Theme => {
	const saved = localStorage.getItem(KEY)
	return saved === 'light' || saved === 'dark' ? saved : 'auto'
}

export const applyTheme = () => {
	const theme = read()
	const resolved = theme === 'auto' ? (dark.matches ? 'dark' : 'light') : theme
	document.documentElement.dataset.theme = resolved
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute('content', resolved === 'dark' ? '#0b0c0e' : '#ffcc14')
}

dark.addEventListener('change', applyTheme)

export const useTheme = () => {
	const theme = useSyncExternalStore((listener) => {
		listeners.add(listener)
		return () => listeners.delete(listener)
	}, read)

	const setTheme = (next: Theme) => {
		localStorage.setItem(KEY, next)
		applyTheme()
		for (const listener of listeners) listener()
	}

	return { theme, setTheme }
}
