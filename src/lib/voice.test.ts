import { expect, it } from 'vitest'

import { entriesOf, type Item, ofAnimal, without } from './voice'

const item = (
	kind: Item['kind'],
	animalUuid: string | undefined,
	data: object,
	operation = 'create'
) => ({ kind, operation: { operation, animalUuid, data } }) as Item
const known = (uuid: string) => uuid !== '999'

const limps = item('health', '11', { type: 'HoofCare', reason: 'cojera' })
const sick = item('animals', '11', { healthStatus: 'sick', weight: null }, 'update')
const birth = item('health', '3', { type: 'Birth' })
const calf = item('animals', undefined, { animalId: '22', gender: 'Female' })
const family = item('relations', undefined, {
	parentAnimalUuid: '3',
	childAnimalUuid: 'generated-uuid-22',
})
const calfShot = item('health', 'generated-uuid-22', { type: 'Vaccination' })

it('puts together what is one thing for a person', () => {
	const entries = entriesOf([birth, limps, sick, calf, family], known)
	expect(entries.map(({ items }) => items)).toEqual([[birth], [limps, sick], [calf, family]])
})

it('shows the same thing done to many animals once, and lets one of them out', () => {
	const milk = (uuid: string, quantity = 25) => item('production', uuid, { quantity })
	const items = [milk('1'), milk('2'), milk('4', 9), milk('3'), milk('999')]
	const entries = entriesOf(items, known)
	expect(entries.map(({ animals }) => animals)).toEqual([['1', '2', '3'], ['4'], ['999']])
	expect(without(items, ofAnimal(entries[0], '2'))).toEqual([items[0], ...items.slice(2)])
})

it('puts the things of one animal together', () => {
	const milk = item('production', '11', { quantity: 5 })
	const other = item('production', '4', { quantity: 9 })
	const entries = entriesOf([milk, other, limps], known)
	expect(entries.map(({ animals }) => animals[0])).toEqual(['11', '11', '4'])
})

it('drops what was about a new animal along with it', () => {
	expect(without([birth, calf, family, calfShot], [calf])).toEqual([birth])
})
