import { FirebaseError } from 'firebase/app'
import {
	EmailAuthProvider,
	GoogleAuthProvider,
	onAuthStateChanged,
	reauthenticateWithCredential,
	sendPasswordResetEmail,
	signInWithEmailAndPassword,
	signInWithPopup,
	signOut,
	updatePassword,
} from 'firebase/auth'

import { auth } from '@/config/firebaseConfig'

import { useSession } from '@/store/useSession'
import { useUi } from '@/store/useUi'

import i18n from '@/i18n'
import type { User } from '@/types'
import { call, isNoSignal, queryClient } from './client'

const loadProfile = async () => {
	const user = await call<User>({ fn: 'auth', operation: 'getUserProfile' })
	useSession.getState().setUser(user)
	if (user.language && user.language !== i18n.language) await i18n.changeLanguage(user.language)
}

const forget = () => {
	// Phones are shared on a farm: the next person must not see the last one's data.
	queryClient.clear()
	useUi.setState({ notices: [] })
	useSession.setState({ user: null, farmUuid: null })
}

/** Follows Firebase's session. Runs once, for the life of the app. */
export const watchSession = () =>
	onAuthStateChanged(auth, async (account) => {
		const { user, setReady } = useSession.getState()

		if (!account) {
			if (user) forget()
			setReady()
			return
		}

		const known = user?.uuid === account.uid
		if (user && !known) forget()
		// Someone already known on this phone gets in at once; the profile refreshes behind.
		if (known) setReady()

		try {
			await loadProfile()
		} catch (error) {
			const refused =
				error instanceof FirebaseError &&
				['functions/not-found', 'functions/permission-denied'].includes(error.code)
			// Someone already inside stays inside through a bad signal or a server hiccup. Only a
			// clear "you are not on any farm" takes them out. The account itself is never deleted.
			if (!known || refused) {
				useSession.setState({ user: null, farmUuid: null })
				await signOut(auth)
				useUi.setState({
					loginError: refused
						? 'login.notInvited'
						: isNoSignal(error)
							? 'errors.noSignal'
							: 'errors.unexpected',
				})
			}
		} finally {
			setReady()
		}
	})

const noteLogin = () =>
	call({ fn: 'auth', operation: 'trackUserLogin' }).catch(() => {
		// Only a log of who came in; never a reason to keep someone out.
	})

export const signInWithEmail = async (email: string, password: string) => {
	await signInWithEmailAndPassword(auth, email, password)
	void noteLogin()
}

export const signInWithGoogle = () => signInWithPopup(auth, new GoogleAuthProvider())

export const sendPasswordEmail = (email: string) => {
	auth.languageCode = i18n.language === 'eng' ? 'en' : 'es'
	return sendPasswordResetEmail(auth, email)
}

export const hasPassword = (): boolean =>
	auth.currentUser?.providerData.some(({ providerId }) => providerId === 'password') ?? false

export const changePassword = async (current: string, next: string) => {
	const account = auth.currentUser!
	await reauthenticateWithCredential(account, EmailAuthProvider.credential(account.email!, current))
	await updatePassword(account, next)
}

export const logOut = () => signOut(auth)
