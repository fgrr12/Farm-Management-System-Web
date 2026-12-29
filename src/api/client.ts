import { onlineManager, QueryClient } from '@tanstack/react-query'
import { FirebaseError } from 'firebase/app'
import { httpsCallable } from 'firebase/functions'

import { functions } from '@/config/firebaseConfig'

import { useSession } from '@/store/useSession'
import { showToast } from '@/store/useUi'
import { keepUnsent } from '@/store/useUnsent'

import i18n from '@/i18n'

/** One backend call: the Cloud Function of a domain and the operation inside it. */
export interface Call {
	fn: string
	operation: string
	params?: Record<string, unknown>
	/** Set on writes that can be sent again: the backend does each number only once. */
	requestId?: string
}

export const call = async <T>({ fn, operation, params, requestId }: Call): Promise<T> => {
	const { farmUuid } = useSession.getState()
	const { data } = await httpsCallable<unknown, { success: boolean; data: T }>(functions, fn, {
		timeout: 60_000,
	})({ operation, language: i18n.language, ...(farmUuid && { farmUuid }), ...params, requestId })
	return data.data
}

/** The request never got an answer. Firebase reports that as a bare "internal". */
export const isNoSignal = (error: unknown): boolean =>
	error instanceof FirebaseError &&
	((error.code === 'functions/internal' && /^internal( \[0\])?$/.test(error.message)) ||
		error.code === 'functions/unavailable' ||
		error.code === 'functions/deadline-exceeded' ||
		error.code === 'auth/network-request-failed')

/** The backend already answers in the user's language; only the codes without a sentence are ours. */
export const errorMessage = (error: unknown): string => {
	if (isNoSignal(error)) return i18n.t('errors.noSignal')
	if (error instanceof FirebaseError && error.code.startsWith('functions/')) {
		return error.code === 'functions/internal' || /^[a-z-]+$/i.test(error.message)
			? i18n.t('errors.unexpected')
			: // The SDK adds the HTTP code to the sentence: "... [409]".
				error.message.replace(/ \[\d+\]$/, '')
	}
	return i18n.t('errors.unexpected')
}

const DAY = 24 * 60 * 60 * 1000

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 60_000,
			gcTime: 7 * DAY,
			retry: (count, error) => isNoSignal(error) && count < 2,
		},
	},
})

/**
 * A phone in the field often says it is online when nothing gets through. After failing twice that
 * counts as no signal, and a small request finds out when it is back.
 */
export const loseSignal = () => {
	if (!onlineManager.isOnline()) return
	onlineManager.setOnline(false)
	const look = () =>
		setTimeout(async () => {
			if (onlineManager.isOnline()) return
			// HEAD: the service worker only answers GET, so this one really goes out.
			const back = await fetch('/', { method: 'HEAD', cache: 'no-store' }).then(
				({ ok }) => ok,
				() => false
			)
			if (back) onlineManager.setOnline(true)
			else look()
		}, 15_000)
	look()
}

/** Writes a form is waiting for: if one fails, what was typed is still on that screen. */
export const awaited = new Set<string>()

// Every write is plain data under one key, so writes made without signal survive closing the app
// and go out in order when it comes back.
queryClient.setMutationDefaults(['api'], {
	mutationFn: (request: Call) => call(request),
	retry: (count, error) => {
		if (!isNoSignal(error)) return false
		// With no signal React Query pauses the write instead of sending it again.
		if (count >= 1) loseSignal()
		return true
	},
	retryDelay: 1500,
	scope: { id: 'api' },
	onSuccess: () => queryClient.invalidateQueries(),
	onError: (error, request: Call) => {
		if (request.requestId && awaited.has(request.requestId)) showToast(errorMessage(error), 'bad')
		else keepUnsent(request, errorMessage(error))
	},
})
