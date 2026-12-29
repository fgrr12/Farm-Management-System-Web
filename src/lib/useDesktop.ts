import { useSyncExternalStore } from 'react'

/** The same width as Tailwind's `lg`. For what a computer shows and a phone does not even ask for. */
const wide = window.matchMedia('(min-width: 1024px)')

export const useDesktop = (): boolean =>
	useSyncExternalStore(
		(onChange) => {
			wide.addEventListener('change', onChange)
			return () => wide.removeEventListener('change', onChange)
		},
		() => wide.matches
	)
