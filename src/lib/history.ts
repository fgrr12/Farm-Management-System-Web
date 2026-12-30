import dayjs from 'dayjs'

import type { Animal, HealthRecord, HealthStatus } from '@/types'

/** A birth note and its calves, twins too, hardly ever have the same day written. */
const ONE_BIRTH_DAYS = 100
/** Few write down that it got well: after this long, being sick is another time. */
const ONE_SICKNESS_DAYS = 30

const daysBetween = (from: string, to: string) => dayjs(to).diff(from, 'day')

export interface Birth {
	/** Unknown for a calf nobody wrote the birth date of. */
	date?: string
	record?: HealthRecord
	calves: Animal[]
}

export interface Births {
	count: number
	/** The ones something is known of, the newest first. */
	list: Birth[]
	last?: string
	/** On average, in months. */
	apart?: number
}

/** From the birth notes and from the calves that have her as their mother, each birth once. */
export const birthsOf = (
	animal: Pick<Animal, 'uuid' | 'earlierBirths'>,
	records: HealthRecord[],
	herd: Animal[]
): Births => {
	const calves = herd.filter(({ motherUuid }) => motherUuid === animal.uuid)
	const days = [
		...records
			.filter(({ type }) => type === 'Birth')
			.map((record) => ({ date: record.date.slice(0, 10), record, calves: [] as Animal[] })),
		...calves.flatMap((calf) =>
			calf.birthDate
				? [{ date: calf.birthDate.slice(0, 10), record: undefined, calves: [calf] }]
				: []
		),
	].sort((a, b) => a.date.localeCompare(b.date))

	const dated: (Birth & { date: string })[] = []
	for (const day of days) {
		const birth = dated.at(-1)
		if (birth && daysBetween(birth.date, day.date) <= ONE_BIRTH_DAYS) {
			birth.record ??= day.record
			birth.calves.push(...day.calves)
		} else dated.push({ ...day })
	}
	// A calf with no birth date is that of a note without one, or else of a birth nobody wrote down.
	const undated = calves
		.filter(({ birthDate }) => !birthDate)
		.slice(dated.filter((birth) => birth.calves.length === 0).length)
		.map((calf) => ({ calves: [calf] }))
	const [first, last] = [dated[0]?.date, dated.at(-1)?.date]

	return {
		count: dated.length + undated.length + (animal.earlierBirths ?? 0),
		list: [...dated.reverse(), ...undated],
		last,
		apart:
			first && last && dated.length > 1 && undated.length === 0
				? Math.round(daysBetween(first, last) / (dated.length - 1) / 30.44)
				: undefined,
	}
}

/** In the order they come. `Map.groupBy` is missing on phones older than 2024. */
export const groupBy = <T>(items: T[], keyOf: (item: T) => string): [string, T[]][] => {
	const groups = new Map<string, T[]>()
	for (const item of items) {
		const key = keyOf(item)
		const group = groups.get(key)
		if (group) group.push(item)
		else groups.set(key, [item])
	}
	return [...groups]
}

/** Things of a list by the year they happened, the newest first; '' for the ones without a date. */
export const byYear = <T extends { date?: string }>(items: T[]): [string, T[]][] =>
	groupBy(items, ({ date }) => date?.slice(0, 4) ?? '').sort(([a], [b]) => b.localeCompare(a))

const UNWELL: (HealthStatus | null | undefined)[] = ['sick', 'critical', 'treatment']

export const isSickNote = ({ healthStatus }: HealthRecord): boolean => UNWELL.includes(healthStatus)

/** How many times it got sick, not how many notes there are of each, and when the last one began. */
export const sicknessesOf = (records: HealthRecord[]): { count: number; last?: string } => {
	let count = 0
	let last: string | undefined
	/** Day of the last note of the sickness it still has. */
	let since: string | undefined
	// They come from the newest to the oldest.
	const inOrder = [...records].reverse().sort((a, b) => a.date.localeCompare(b.date))
	for (const note of inOrder) {
		const { date } = note
		if (note.healthStatus === 'healthy') since = undefined
		if (!isSickNote(note)) continue
		if (!since || daysBetween(since, date) > ONE_SICKNESS_DAYS) {
			count++
			last = date
		}
		since = date
	}
	return { count, last }
}
