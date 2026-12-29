import { expect, it } from 'vitest'

import type { Animal } from '@/types'
import { relativesOf } from './family'

const animal = (uuid: string, more: Partial<Animal> = {}) =>
	({ uuid, animalId: uuid, gender: 'Female', ...more }) as Animal

it('finds the parents of an animal, also from outside, and its calves', () => {
	const cow = animal('10', { motherUuid: '2', fatherName: 'Ramón' })
	const herd = [
		cow,
		animal('2'),
		animal('31', { motherUuid: '10', gender: 'Male' }),
		animal('9', { motherUuid: '10' }),
		animal('40'),
	]
	expect(relativesOf(cow, herd).map(({ relation, name }) => `${relation} ${name}`)).toEqual([
		'Mother 2',
		'Father Ramón',
		'Daughter 9',
		'Son 31',
	])
	expect(relativesOf(animal('40'), herd)).toEqual([])
})
