import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { Call } from '@/api/client'

import { useSession } from './useSession'

export interface Unsent {
	request: Call
	/** Why the backend refused it, in the user's words. */
	reason: string
	/** Phones are shared: each person only sees their own. */
	userUuid?: string
}

/**
 * Notes the person was told were written down, and the backend refused later. They stay here until
 * someone sends them again or throws them away.
 */
export const useUnsent = create<{ items: Unsent[] }>()(
	persist(() => ({ items: [] as Unsent[] }), { name: 'unsent' })
)

export const keepUnsent = (request: Call, reason: string) =>
	useUnsent.setState(({ items }) => ({
		items: [...items, { request, reason, userUuid: useSession.getState().user?.uuid }],
	}))

export const dropUnsent = (item: Unsent) =>
	useUnsent.setState(({ items }) => ({
		items: items.filter(({ request }) => request.requestId !== item.request.requestId),
	}))
