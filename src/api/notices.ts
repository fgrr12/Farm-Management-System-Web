import { useEmulators, VITE_FIREBASE_VAPID_KEY } from '@/config/environment'
import { app, auth } from '@/config/firebaseConfig'

import { useUi } from '@/store/useUi'

import type { Notice } from '@/types'
import { call } from './client'

const PUSH_TOKEN = 'push-token'

let emulatorConnected = false

/**
 * Follows the farm's notices live. Firestore is the heaviest part of Firebase, so it loads after
 * the screen is up. Returns the function that stops it.
 */
export const watchNotices = (farmUuid: string): (() => void) => {
	let stop: (() => void) | undefined
	let cancelled = false

	const start = async () => {
		const {
			collection,
			connectFirestoreEmulator,
			getFirestore,
			limit,
			onSnapshot,
			orderBy,
			query,
			where,
		} = await import('firebase/firestore')
		const firestore = getFirestore(app)
		if (useEmulators && !emulatorConnected) {
			connectFirestoreEmulator(firestore, 'localhost', 8080)
			emulatorConnected = true
		}
		if (cancelled) return

		stop = onSnapshot(
			query(
				collection(firestore, 'notifications'),
				where('farmUuid', '==', farmUuid),
				orderBy('createdAt', 'desc'),
				limit(50)
			),
			({ docs }) => {
				const uid = auth.currentUser?.uid
				useUi.setState({
					notices: docs
						.map((doc) => ({ uuid: doc.id, ...doc.data() }) as any)
						.filter((notice) => !notice.dismissedBy?.includes(uid))
						.map((notice): Notice => ({ ...notice, read: notice.readBy?.includes(uid) ?? false })),
				})
			},
			(error) => console.warn('Notices are not available:', error.code)
		)
	}

	start().catch((error) => console.warn('Notices are not available:', error))
	return () => {
		cancelled = true
		stop?.()
	}
}

export const canPush = (): boolean =>
	'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window

/** Asks for permission and registers this phone. True when notices will arrive. */
export const enablePush = async (): Promise<boolean> => {
	if (!canPush() || (await Notification.requestPermission()) !== 'granted') return false

	const { getMessaging, getToken } = await import('firebase/messaging')
	const token = await getToken(getMessaging(app), {
		vapidKey: VITE_FIREBASE_VAPID_KEY,
		// Our own worker shows the notices. Without this Firebase installs a second one.
		serviceWorkerRegistration: await navigator.serviceWorker.ready,
	})
	const agent = navigator.userAgent
	const platform = /iPhone|iPad/.test(agent) ? 'ios' : /Android/.test(agent) ? 'android' : 'web'
	await call({ fn: 'notifications', operation: 'registerDeviceToken', params: { token, platform } })
	localStorage.setItem(PUSH_TOKEN, token)
	return true
}

/** The phone already said yes to notices: they are now for whoever is signed in. */
export const renewPush = () => {
	if (canPush() && Notification.permission === 'granted') enablePush().catch(console.warn)
}

/** Phones are shared: whoever signs out stops getting notices here. Never keeps them waiting. */
export const forgetPush = async () => {
	const token = localStorage.getItem(PUSH_TOKEN)
	if (!token) return
	localStorage.removeItem(PUSH_TOKEN)
	await Promise.race([
		call({ fn: 'notifications', operation: 'removeDeviceToken', params: { token } }).catch(
			console.warn
		),
		new Promise((resolve) => setTimeout(resolve, 3000)),
	])
}

/** The worker older versions installed for Firebase; with it alive every notice would show twice. */
export const removeOldPushWorker = async () => {
	const registration = await navigator.serviceWorker?.getRegistration(
		'/firebase-cloud-messaging-push-scope'
	)
	if (registration?.active?.scriptURL.endsWith('firebase-messaging-sw.js')) {
		await registration.unregister()
		if (Notification.permission === 'granted') await enablePush()
	}
}
