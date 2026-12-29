import { useTranslation } from 'react-i18next'

import type { Animal } from '@/types'

/** "Sana" / "Sano": Spanish needs to know which animal it is talking about. */
export const useStatusText = () => {
	const { t } = useTranslation()
	return ({
		healthStatus,
		gender,
		soldDate,
		deathDate,
		lostDate,
	}: Pick<Animal, 'healthStatus' | 'gender' | 'soldDate' | 'deathDate' | 'lostDate'>): string => {
		if (deathDate) return t('status.dead')
		const context = gender === 'Male' ? 'male' : undefined
		if (soldDate) return t('status.sold', { context })
		if (lostDate) return t('status.lost', { context })
		return t(`status.${healthStatus}`, { context })
	}
}
