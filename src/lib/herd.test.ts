import { expect, it } from 'vitest'

import type { Animal } from '@/types'
import { inOrder, withoutOfficialTag } from './herd'

const animal = (animalId: string, changes: Partial<Animal> = {}) =>
	({ animalId, speciesUuid: 'cattle', gender: 'Female', weight: 0, ...changes }) as Animal
const numbers = (animals: Animal[]) => animals.map(({ animalId }) => animalId).join(' ')

it('asks for the official tag only where the farm already uses it', () => {
	const herd = [
		animal('1', { officialId: '123456789' }),
		animal('2'),
		animal('3', { soldDate: '2026-01-01' }),
		animal('7', { speciesUuid: 'horses' }),
	]
	expect(numbers(withoutOfficialTag(herd))).toBe('2')
	expect(withoutOfficialTag(herd.slice(1))).toEqual([])
})

it('orders the herd by a column, with the blanks last both ways', () => {
	const text = { breed: () => 'Jersey', status: () => 'Sana' }
	const herd = [
		animal('10', { weight: 300, birthDate: '2020-01-01' }),
		animal('9', { weight: 450, birthDate: '2025-01-01' }),
		animal('2'),
	]
	expect(numbers(inOrder(herd, 'number', false, text))).toBe('2 9 10')
	expect(numbers(inOrder(herd, 'number', true, text))).toBe('10 9 2')
	expect(numbers(inOrder(herd, 'weight', false, text))).toBe('10 9 2')
	expect(numbers(inOrder(herd, 'weight', true, text))).toBe('9 10 2')
	expect(numbers(inOrder(herd, 'age', false, text))).toBe('9 10 2')
	expect(numbers(inOrder(herd, 'breed', true, text))).toBe('2 9 10')
})
