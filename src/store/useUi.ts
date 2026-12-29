import { create } from 'zustand'

import type { Notice } from '@/types'

interface Toast {
	id: number
	message: string
	tone: 'ok' | 'bad'
	undo?: () => void
}

interface Question {
	title: string
	message?: string
	accept: string
	/** "No, volver" when it is left out. */
	refuse?: string
	danger?: boolean
	answer: (accepted: boolean) => void
}

interface UiStore {
	toast: Toast | null
	question: Question | null
	voiceOpen: boolean
	notices: Notice[]
	/** Why the last sign-in was undone; the login screen shows it. */
	loginError: 'errors.noSignal' | 'errors.unexpected' | 'login.notInvited' | null
}

export const useUi = create<UiStore>(() => ({
	toast: null,
	question: null,
	voiceOpen: false,
	notices: [],
	loginError: null,
}))

export const showToast = (message: string, tone: Toast['tone'] = 'ok', undo?: () => void) =>
	useUi.setState({ toast: { id: Date.now(), message, tone, undo } })

/** Asks before something that cannot be undone. `if (await ask({...})) remove()` */
export const ask = (question: Omit<Question, 'answer'>): Promise<boolean> =>
	new Promise((resolve) => {
		useUi.setState({
			question: {
				...question,
				answer: (accepted) => {
					useUi.setState({ question: null })
					resolve(accepted)
				},
			},
		})
	})
