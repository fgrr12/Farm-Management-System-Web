import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions'

import {
	useEmulators,
	useFunctionsEmulator,
	VITE_API_KEY,
	VITE_APP_ID,
	VITE_AUTH_DOMAIN,
	VITE_FUNCTIONS_EMULATOR_URL,
	VITE_MESSAGING_SENDER_ID,
	VITE_PROJECT_ID,
	VITE_STORAGE_BUCKET,
} from './environment'

/*
 * NOTE: authDomain deliberately stays on Firebase's own `<project>.firebaseapp.com`.
 *
 * The handler URL doubles as the OAuth `redirect_uri`, and Google only has
 * `https://<project>.firebaseapp.com/__/auth/handler` registered on the project's OAuth client.
 * Switching to our own host without adding the new URI under Google Cloud Console → Credentials →
 * OAuth 2.0 Client ID → Authorized redirect URIs breaks sign-in with `redirect_uri_mismatch`.
 */
export const app = initializeApp({
	apiKey: VITE_API_KEY,
	authDomain: VITE_AUTH_DOMAIN,
	projectId: VITE_PROJECT_ID,
	storageBucket: VITE_STORAGE_BUCKET,
	messagingSenderId: VITE_MESSAGING_SENDER_ID,
	appId: VITE_APP_ID,
})

export const auth = getAuth(app)
export const functions = getFunctions(app)

if (useEmulators) connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true })

if ((useEmulators || useFunctionsEmulator) && VITE_FUNCTIONS_EMULATOR_URL) {
	const url = new URL(VITE_FUNCTIONS_EMULATOR_URL)
	connectFunctionsEmulator(functions, url.hostname, Number(url.port))
}
