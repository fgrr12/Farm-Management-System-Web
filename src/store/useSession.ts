import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { User } from '@/types'

interface SessionStore {
	user: User | null
	/** The farm on screen. For everyone but the admin it is simply their own. */
	farmUuid: string | null
	/** False until Firebase has said who is signed in. */
	ready: boolean
	setUser: (user: User | null) => void
	setFarmUuid: (farmUuid: string) => void
	setReady: () => void
}

// Kept in localStorage so the app opens in the paddock with no signal.
export const useSession = create<SessionStore>()(
	persist(
		(set) => ({
			user: null,
			farmUuid: null,
			ready: false,
			setUser: (user) =>
				set((state) => ({
					user,
					farmUuid: user?.role === 'admin' ? state.farmUuid : (user?.farmUuid ?? null),
				})),
			setFarmUuid: (farmUuid) => set({ farmUuid }),
			setReady: () => set({ ready: true }),
		}),
		{ name: 'session', partialize: ({ user, farmUuid }) => ({ user, farmUuid }) }
	)
)

/** Owners and admins manage people, money and the farm itself. */
export const useIsOwner = (): boolean =>
	useSession(({ user }) => user?.role === 'owner' || user?.role === 'admin')
