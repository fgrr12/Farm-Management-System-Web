import { useSyncExternalStore } from 'react'

interface InstallEvent extends Event {
	prompt: () => Promise<void>
}

let offer: InstallEvent | null = null
const listeners = new Set<() => void>()
const change = (next: InstallEvent | null) => {
	offer = next
	for (const listener of listeners) listener()
}

window.addEventListener('beforeinstallprompt', (event) => {
	event.preventDefault()
	change(event as InstallEvent)
})
window.addEventListener('appinstalled', () => change(null))

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches

/** `install` when the browser can do it; `byHand` on iPhone, where only the Share menu can. */
export const useInstall = () => {
	const event = useSyncExternalStore(
		(listener) => {
			listeners.add(listener)
			return () => listeners.delete(listener)
		},
		() => offer
	)
	return {
		install: event && (() => event.prompt()),
		byHand: !event && !isInstalled() && /iPhone|iPad/.test(navigator.userAgent),
	}
}
