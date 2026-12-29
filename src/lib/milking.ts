import { AppRoutes } from '@/config/routes'

import type { MilkingRow, Session } from '@/types'
import { parseDecimal, toInput } from './format'

/** What was typed, by animal. Lives on the phone until it is saved. */
export type Draft = Record<string, string>

export const draftKey = (farmUuid: string | null, date: string, session: Session) =>
	`milking:${farmUuid}:${date}:${session}`

export const readDraft = (key: string): Draft => {
	try {
		return JSON.parse(localStorage.getItem(key) ?? '{}')
	} catch {
		return {}
	}
}

export const writeDraft = (key: string, draft: Draft) => {
	if (Object.keys(draft).length === 0) localStorage.removeItem(key)
	else localStorage.setItem(key, JSON.stringify(draft))
}

/** What was typed and never saved, oldest first. */
export const openDrafts = (farmUuid: string | null) =>
	Object.keys(localStorage)
		.filter((key) => key.startsWith(`milking:${farmUuid}:`))
		.sort()
		.map((key) => {
			const [date, session] = key.split(':').slice(-2) as [string, Session]
			return { key, date, session, cows: Object.values(readDraft(key)).filter(Boolean).length }
		})
		.filter(({ cows }) => cows > 0)

export const milkingPath = (date: string, session: Session) =>
	`${AppRoutes.MILKING}?date=${date}&session=${session}`

/** Numbers already sent, back in their boxes. */
export const draftFrom = (entries: { animalUuid: string; quantity: number | null }[]): Draft =>
	Object.fromEntries(entries.map(({ animalUuid, quantity }) => [animalUuid, toInput(quantity)]))

/** 128 instead of 12,8 is the usual slip: far more than last time, or more than any cow gives. */
export const looksWrong = (quantity: number, previous: number | null): boolean =>
	quantity > 60 || (previous !== null && previous > 0 && quantity > previous * 2.5)

export const summarize = (rows: MilkingRow[], draft: Draft) => {
	const textOf = (row: MilkingRow) => draft[row.animalUuid] ?? toInput(row.quantity)
	const known = new Set(rows.map(({ animalUuid }) => animalUuid))
	const texts = [
		...rows.map(textOf),
		...Object.entries(draft)
			.filter(([uuid]) => !known.has(uuid))
			.map(([, text]) => text),
	]
	const numbers = texts.map(parseDecimal)
	const filled = numbers.filter((n): n is number => n !== null && !Number.isNaN(n))

	return {
		textOf,
		cows: filled.length,
		total: Math.round(filled.reduce((sum, n) => sum + n, 0) * 10) / 10,
		hasError: numbers.some((n) => Number.isNaN(n)),
		entries: Object.entries(draft).map(([animalUuid, text]) => ({
			animalUuid,
			quantity: parseDecimal(text),
		})),
	}
}
