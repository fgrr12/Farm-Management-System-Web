import { expect, it } from 'vitest'

import type { Animal, HealthRecord } from '@/types'
import { birthsOf, byYear, sicknessesOf } from './history'

const cow = { uuid: 'cow' }
const birth = (date: string) => ({ type: 'Birth', date }) as HealthRecord
const calf = (birthDate?: string) => ({ motherUuid: 'cow', birthDate }) as Animal

it('counts each birth once, from the notes and the calves', () => {
	const notes = [birth('2025-03-01'), birth('2024-01-10')]
	expect(birthsOf(cow, [], [])).toEqual({
		count: 0,
		list: [],
		last: undefined,
		apart: undefined,
	})
	// Her calf, written some days off, and twins.
	expect(birthsOf(cow, notes, [calf('2025-03-09'), calf('2025-03-09')])).toMatchObject({
		count: 2,
		list: [
			{ date: '2025-03-01', record: notes[0], calves: [{}, {}] },
			{ date: '2024-01-10', calves: [] },
		],
		last: '2025-03-01',
		apart: 14,
	})
	// A calf of a birth nobody noted, and another cow's.
	const herd = [calf('2026-04-01'), { motherUuid: 'other', birthDate: '2020-01-01' } as Animal]
	expect(birthsOf(cow, notes, herd)).toMatchObject({ count: 3, last: '2026-04-01' })
	expect(birthsOf({ ...cow, earlierBirths: 4 }, notes, [])).toMatchObject({ count: 6 })
})

it('takes a calf without a birth date for that of a note, while there are any', () => {
	expect(birthsOf(cow, [birth('2025-03-01')], [calf()]).count).toBe(1)
	expect(birthsOf(cow, [birth('2025-03-01')], [calf(), calf()]).count).toBe(2)
	expect(birthsOf(cow, [], [calf(), calf('2025-03-01')]).list.map(({ date }) => date)).toEqual([
		'2025-03-01',
		undefined,
	])
})

it('counts the times it got sick, not the notes', () => {
	const note = (date: string, healthStatus?: string) => ({ date, healthStatus }) as HealthRecord
	expect(sicknessesOf([note('2026-01-01'), note('2025-01-01', 'healthy')]).count).toBe(0)
	const records = [
		note('2026-08-03', 'treatment'),
		note('2026-08-01', 'sick'),
		note('2026-02-20', 'critical'),
		note('2026-02-12', 'healthy'),
		note('2026-02-10', 'treatment'),
		note('2026-02-10', 'sick'),
	]
	expect(sicknessesOf(records)).toEqual({ count: 3, last: '2026-08-01' })
	// Sick and well again the same day, the way the newest first list brings them.
	expect(
		sicknessesOf([
			note('2026-02-10', 'sick'),
			note('2026-02-10', 'healthy'),
			note('2026-02-09', 'sick'),
		]).count
	).toBe(2)
})

it('things by year, the newest first and the ones without a date last', () => {
	const [a, b, c, d] = [{ date: '2025-12-31' }, { date: '2026-01-01' }, {}, { date: '2025-02-01' }]
	expect(byYear([a, b, c, d])).toEqual([
		['2026', [b]],
		['2025', [a, d]],
		['', [c]],
	])
})
