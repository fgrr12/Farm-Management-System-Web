import type { Animal } from '@/types'
import { byNumber, isOnFarm } from './format'

/**
 * The ones still without a SENASA tag. Only of the species where some animal has one: horses are not
 * asked for it, nor is a farm that does not write those numbers down.
 */
export const withoutOfficialTag = (animals: Animal[]): Animal[] => {
	const tagged = new Set(animals.filter((a) => a.officialId).map((a) => a.speciesUuid))
	return animals.filter((a) => isOnFarm(a) && !a.officialId && tagged.has(a.speciesUuid))
}

export type HerdOrder = 'number' | 'breed' | 'gender' | 'age' | 'weight' | 'status'

/** By what a column says. The ones with nothing written there always go last. */
export const inOrder = (
	animals: Animal[],
	by: HerdOrder,
	down: boolean,
	textOf: { breed: (animal: Animal) => string; status: (animal: Animal) => string }
): Animal[] => {
	const written = (animal: Animal): string | number => {
		switch (by) {
			case 'breed':
			case 'status':
				return textOf[by](animal)
			case 'gender':
				return animal.gender
			case 'weight':
				return animal.weight
			// The youngest was born last.
			case 'age':
				return animal.birthDate ? -Date.parse(animal.birthDate) : ''
			default:
				return ''
		}
	}
	const isEmpty = (value: string | number) => value === '' || value === 0
	return [...animals].sort((a, b) => {
		const [first, second] = [written(a), written(b)]
		if (by !== 'number' && isEmpty(first) !== isEmpty(second)) return isEmpty(first) ? 1 : -1
		const order =
			typeof first === 'number' && typeof second === 'number'
				? first - second
				: String(first).localeCompare(String(second))
		if (order !== 0) return down ? -order : order
		return by === 'number' && down ? byNumber(b, a) : byNumber(a, b)
	})
}
