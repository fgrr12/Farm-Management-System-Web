import { expect, it } from 'vitest'

import eng from './eng.json'
import spa from './spa.json'

const flat = (texts: object, path = ''): Record<string, string> =>
	Object.assign(
		{},
		...Object.entries(texts).map(([key, value]) =>
			typeof value === 'string' ? { [path + key]: value } : flat(value, `${path}${key}.`)
		)
	)
const blanks = (text: string) => (text.match(/{{\w+}}/g) ?? []).sort()

it('says the same things in both languages', () => {
	const spanish = flat(spa)
	const english = flat(eng)
	expect(Object.keys(english).sort()).toEqual(Object.keys(spanish).sort())
	for (const key of Object.keys(spanish)) {
		expect(blanks(english[key]), key).toEqual(blanks(spanish[key]))
	}
})
