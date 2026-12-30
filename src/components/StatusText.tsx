import { useTranslation } from 'react-i18next'

import { useToday } from '@/api/hooks'

import { isOnFarm, today } from '@/lib/format'
import { lookOf } from '@/lib/health'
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

/** How an animal is, in words and in the colour of its tag: the two always go together. */
export const useHowItIs = () => {
	const { t } = useTranslation()
	const statusText = useStatusText()
	// The ones the first screen also lists: well again, but with medicine still in the milk.
	const noMilkSale = new Set(
		useToday(today())
			.data?.attention.filter(({ withdrawalEndDate }) => withdrawalEndDate)
			.map(({ animalUuid }) => animalUuid)
	)
	return (animal: Animal) => {
		if (!isOnFarm(animal)) return { words: statusText(animal), look: 'gone' as const }
		const held = noMilkSale.has(animal.uuid)
		return {
			words:
				held && ['healthy', 'unknown'].includes(animal.healthStatus)
					? t('today.noMilkSale')
					: statusText(animal),
			look: lookOf(animal.healthStatus, held),
		}
	}
}
