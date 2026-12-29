import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'

import i18n from '@/i18n'
import { ageOf, byNumber, friendlyDate, parseDecimal, toInput } from './format'

describe('format', () => {
	it('reads decimals with comma or point and refuses the rest', () => {
		expect(['12,5', '12.5', ' 7 ', '', '5.', ',5'].map(parseDecimal)).toEqual([
			12.5,
			12.5,
			7,
			null,
			5,
			0.5,
		])
		expect(['1,2,3', '-4', '12 L', 'abc'].map(parseDecimal)).toEqual([
			Number.NaN,
			Number.NaN,
			Number.NaN,
			Number.NaN,
		])
	})

	it('orders tag numbers like a person', () => {
		const ids = ['10', '9', 'A-3', '101'].map((animalId) => ({ animalId }))
		expect(ids.sort(byNumber).map((a) => a.animalId)).toEqual(['9', '10', '101', 'A-3'])
	})

	it('speaks the chosen language', async () => {
		const birth = dayjs().subtract(1, 'month').format('YYYY-MM-DD')
		await i18n.changeLanguage('spa')
		expect(toInput(12.5)).toBe('12,5')
		expect(friendlyDate(dayjs().format('YYYY-MM-DD'))).toBe('hoy')
		expect(ageOf(birth)).toBe('1 mes')
		await i18n.changeLanguage('eng')
		expect(toInput(12.5)).toBe('12.5')
		expect(ageOf(birth)).toBe('1 month')
	})
})
