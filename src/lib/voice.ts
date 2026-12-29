export const KINDS = ['production', 'health', 'animals', 'tasks', 'calendar', 'relations'] as const
type Kind = (typeof KINDS)[number]

interface Operation {
	operation: string
	animalUuid?: string | null
	data: Record<string, any>
	updateAnimalHealthStatus?: string | null
}
export type Operations = Partial<Record<Kind, Operation[]>>

export interface Item {
	kind: Kind
	operation: Operation
}

/** One thing to read and accept. What only completes the first item goes with it. */
export interface Entry {
	items: [Item, ...Item[]]
	/** The animals it is about: one, several with the very same thing, or none. */
	animals: string[]
}

/** How an animal added in this same message is called until it has a uuid. */
const newUuid = (number: string) => `generated-uuid-${number}`

const adds = ({ kind, operation }: Item): boolean =>
	kind === 'animals' && operation.operation === 'create'

export const aboutOf = (item: Item): string | null | undefined => {
	const { data, animalUuid } = item.operation
	if (adds(item)) return newUuid(data.animalId ?? '?')
	if (item.kind === 'relations') return data.childAnimalUuid
	return item.kind === 'calendar' ? data.relatedAnimalUuid : animalUuid
}

/** "The cow is sick" beside "she limps", or whose calf the new one is: not things of their own. */
const completes = (item: Item, [host]: Entry['items']): boolean => {
	if (item.kind === 'relations') return adds(host)
	const said = Object.entries(item.operation.data).filter(([, value]) => value != null)
	return (
		item.kind === 'animals' &&
		!adds(item) &&
		host.kind === 'health' &&
		said.length === 1 &&
		said[0][0] === 'healthStatus'
	)
}

const withoutAnimal = ({ items }: Entry) =>
	JSON.stringify(items.map(({ kind, operation: { animalUuid: _, ...rest } }) => [kind, rest]))

export const entriesOf = (items: Item[], isKnown: (uuid: string) => boolean): Entry[] => {
	const entries: Entry[] = []
	for (const item of items) {
		const about = aboutOf(item)
		const host = about && entries.find((e) => e.animals[0] === about && completes(item, e.items))
		if (host) host.items.push(item)
		else entries.push({ items: [item], animals: about ? [about] : [] })
	}

	// "I vaccinated all the cows" is one thing, not thirty.
	const together: Entry[] = []
	for (const entry of entries) {
		const [animal] = entry.animals
		const same =
			animal &&
			isKnown(animal) &&
			!adds(entry.items[0]) &&
			['production', 'health', 'animals'].includes(entry.items[0].kind) &&
			together.find(
				(other) =>
					other.animals[0] &&
					isKnown(other.animals[0]) &&
					withoutAnimal({ ...other, items: ofAnimal(other, other.animals[0]) }) ===
						withoutAnimal(entry)
			)
		if (same) {
			same.items.push(...entry.items)
			same.animals.push(animal)
		} else together.push(entry)
	}

	// What is about the same animal, one below the other.
	const first = (entry: Entry) =>
		together.findIndex(({ animals }) => animals.length === 1 && animals[0] === entry.animals[0])
	const place = new Map(
		together.map((entry, i) => [entry, entry.animals.length === 1 ? first(entry) : i])
	)
	return together.sort((a, b) => place.get(a)! - place.get(b)!)
}

export const ofAnimal = ({ items }: Entry, uuid: string) =>
	items.filter((item) => aboutOf(item) === uuid) as Entry['items']

/** Without an animal that was going to be added, nothing about it can be saved either. */
export const without = (items: Item[], gone: Item[]): Item[] => {
	const never = gone.filter(adds).map(aboutOf)
	return items.filter(
		(item) =>
			!gone.includes(item) &&
			!never.includes(aboutOf(item)) &&
			!never.includes(item.operation.data.parentAnimalUuid)
	)
}
