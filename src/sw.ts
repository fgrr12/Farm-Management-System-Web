/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import {
	cleanupOutdatedCaches,
	createHandlerBoundToURL,
	precacheAndRoute,
} from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope & {
	__WB_MANIFEST: Parameters<typeof precacheAndRoute>[0]
}

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

// Every screen opens without signal, not only "/". `/__/` belongs to Firebase's sign-in.
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/__\//] }))

clientsClaim()

// The app before this one calls server operations that no longer exist, so it is replaced without
// asking. The mark says that has already happened. Can go once no phone has the old version.
const MARK = 'asks-before-updating'
self.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			if (await caches.has(MARK)) return
			await caches.open(MARK)
			await self.skipWaiting()
		})()
	)
})

// The new version waits until the person accepts it on screen.
self.addEventListener('message', (event) => {
	if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('push', (event) => {
	const { notification = {}, data = {} } = event.data?.json() ?? {}
	event.waitUntil(
		self.registration.showNotification(notification.title ?? 'Cattle', {
			body: notification.body,
			icon: '/pwa-192x192.png',
			badge: '/pwa-64x64.png',
			tag: data.notificationUuid,
			data,
		})
	)
})

self.addEventListener('notificationclick', (event) => {
	event.notification.close()
	const { relatedType, relatedId } = event.notification.data ?? {}
	const path = relatedType === 'animal' && relatedId ? `/animals/${relatedId}` : '/notifications'

	event.waitUntil(
		(async () => {
			const [open] = await self.clients.matchAll({ type: 'window' })
			if (!open) return self.clients.openWindow(path)
			await open.focus()
			return open.navigate(path)
		})()
	)
})
