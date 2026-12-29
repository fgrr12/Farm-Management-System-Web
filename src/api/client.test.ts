import { FirebaseError } from 'firebase/app'
import { describe, expect, it } from 'vitest'

import i18n from '@/i18n'
import { errorMessage, isNoSignal } from './client'

const error = (code: string, message: string) => new FirebaseError(`functions/${code}`, message)

describe('errors', () => {
	it('tells no signal from a server that failed', () => {
		expect(isNoSignal(error('internal', 'internal [0]'))).toBe(true)
		expect(isNoSignal(error('internal', 'Error interno [500]'))).toBe(false)
	})

	it('shows the sentence of the server without the code', () => {
		expect(errorMessage(error('already-exists', 'Ya hay alguien con ese correo [409]'))).toBe(
			'Ya hay alguien con ese correo'
		)
		expect(errorMessage(error('internal', 'Error interno [500]'))).toBe(i18n.t('errors.unexpected'))
	})
})
