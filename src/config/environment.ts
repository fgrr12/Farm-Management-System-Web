export const {
	VITE_API_KEY,
	VITE_AUTH_DOMAIN,
	VITE_PROJECT_ID,
	VITE_STORAGE_BUCKET,
	VITE_MESSAGING_SENDER_ID,
	VITE_APP_ID,
	VITE_FIREBASE_VAPID_KEY,
	VITE_USE_EMULATORS,
	VITE_USE_FUNCTIONS_EMULATOR,
	VITE_FUNCTIONS_EMULATOR_URL,
} = import.meta.env

export const isDevelopment = import.meta.env.MODE !== 'production'
export const useEmulators =
	import.meta.env.MODE === 'local-develop' && VITE_USE_EMULATORS === 'true'
/**
 * Run only Cloud Functions against the local emulator while Auth and Firestore keep talking to
 * the real project. Useful for iterating on the backend with real data.
 */
export const useFunctionsEmulator = VITE_USE_FUNCTIONS_EMULATOR === 'true'
