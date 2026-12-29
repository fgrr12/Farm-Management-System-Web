import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'

import i18n from '@/i18n'
import {
	ageOf,
	byNumber,
	friendlyDate,
	parseDecimal,
	parseOfficialId,
	sameOfficialId,
	toInput,
	waitsUntil,
} from './format'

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

	it('reads the number of an official tag however it is written', () => {
		expect(parseOfficialId('188 000 123-456-789')).toBe('188000123456789')
		expect(parseOfficialId('123456789')).toBe('123456789')
		expect(parseOfficialId(' ')).toBe('')
		expect(['12345678', '999000123456789', '12345678A'].map(parseOfficialId)).toEqual([
			null,
			null,
			null,
		])
		expect(sameOfficialId('188000123456789', '123456789')).toBe(true)
		expect(sameOfficialId('', '')).toBe(false)
	})

	it('knows until when a medicine keeps an animal waiting', () => {
		const records = [
			{ meatWithdrawalEndDate: '2026-12-31' },
			{ withdrawalEndDate: '2027-02-01', meatWithdrawalEndDate: '2027-01-05' },
			{},
		]
		expect(waitsUntil(records, 'meatWithdrawalEndDate', '2027-01-05')).toBe('2027-01-05')
		expect(waitsUntil(records, 'meatWithdrawalEndDate', '2027-01-06')).toBeUndefined()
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
