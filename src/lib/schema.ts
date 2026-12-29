import { z } from 'zod'

import { parseDecimal } from './format'

// Messages are keys of the texts file; the fields translate them.
export const text = (max = 100) => z.string().trim().max(max, 'errors.tooLong')
export const required = (max = 100) => text(max).min(1, 'errors.required')
export const email = z.string().trim().pipe(z.email('errors.email'))

/** A number typed in a text box: null when empty. */
export const decimal = (max: number) =>
	z.string().transform((value, context) => {
		const number = parseDecimal(value)
		if (Number.isNaN(number) || (number ?? 0) > max) {
			context.addIssue({ code: 'custom', message: 'errors.number' })
			return z.NEVER
		}
		return number
	})
