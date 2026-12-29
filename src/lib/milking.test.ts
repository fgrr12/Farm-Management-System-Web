import { describe, expect, it, vi } from 'vitest'

import { draftFrom, looksWrong, openDrafts, summarize } from './milking'

describe('milking', () => {
	const rows = [
		{ animalUuid: 'a', quantity: 9, previous: 8 },
		{ animalUuid: 'b', quantity: null, previous: 12 },
		{ animalUuid: 'c', quantity: 5, previous: 5 },
	]

	it('adds saved and typed milk, counting a corrected cow once', () => {
		const result = summarize(rows, { a: '9,5', b: '12', c: '', z: '3' })
		expect(result.total).toBe(24.5)
		expect(result.cows).toBe(3)
		expect(result.hasError).toBe(false)
		expect(result.entries).toEqual([
			{ animalUuid: 'a', quantity: 9.5 },
			{ animalUuid: 'b', quantity: 12 },
			{ animalUuid: 'c', quantity: null },
			{ animalUuid: 'z', quantity: 3 },
		])
	})

	it('stops what is not a number and notices the missing comma', () => {
		expect(summarize(rows, { a: '9..5' }).hasError).toBe(true)
		expect(looksWrong(128, 12.8)).toBe(true)
		expect(looksWrong(15, 12.8)).toBe(false)
		expect(looksWrong(15, null)).toBe(false)
	})
})

describe('milking kept on the phone', () => {
	it('finds what was typed and never saved, only of this farm', () => {
		const kept: Record<string, string> = {
			'milking:f1:2026-12-28:morning': '{"a":"9,5","b":""}',
			'milking:f1:2026-12-27:afternoon': '{"a":""}',
			'milking:f2:2026-12-28:morning': '{"a":"3"}',
			session: '{}',
		}
		vi.stubGlobal('localStorage', { ...kept, getItem: (key: string) => kept[key] ?? null })
		expect(openDrafts('f1')).toEqual([
			{ key: 'milking:f1:2026-12-28:morning', date: '2026-12-28', session: 'morning', cows: 1 },
		])
		vi.unstubAllGlobals()
	})

	it('puts numbers already sent back in their boxes, also a cow that gave nothing', () => {
		expect(
			draftFrom([
				{ animalUuid: 'a', quantity: 9 },
				{ animalUuid: 'b', quantity: 0 },
				{ animalUuid: 'c', quantity: null },
			])
		).toEqual({ a: '9', b: '0', c: '' })
	})
})
