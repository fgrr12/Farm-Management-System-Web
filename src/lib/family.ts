import type { Animal, Relationship } from '@/types'
import { byNumber } from './format'

export interface Relative {
	relation: Relationship
	/** Undefined for a parent from outside the farm. */
	animal?: Animal
	/** Its number, or its name if it is from outside. */
	name: string
}

/** Parents are written on the animal; its calves are whoever has it as a parent. */
export const relativesOf = (animal: Animal, herd: Animal[]): Relative[] => {
	const parent = (relation: 'Mother' | 'Father', uuid?: string | null, name?: string | null) => {
		const found = uuid ? herd.find((other) => other.uuid === uuid) : undefined
		return found || name ? [{ relation, animal: found, name: found?.animalId ?? name! }] : []
	}

	return [
		...parent('Mother', animal.motherUuid, animal.motherName),
		...parent('Father', animal.fatherUuid, animal.fatherName),
		...herd
			.filter(({ motherUuid, fatherUuid }) => [motherUuid, fatherUuid].includes(animal.uuid))
			.sort(byNumber)
			.map((calf) => ({
				relation: calf.gender === 'Male' ? ('Son' as const) : ('Daughter' as const),
				animal: calf,
				name: calf.animalId,
			})),
	]
}
