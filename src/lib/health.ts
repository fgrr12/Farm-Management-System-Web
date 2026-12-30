import i18n from '@/i18n'
import type { HealthRecordType, HealthStatus } from '@/types'

export const HEALTH_ICONS: Record<HealthRecordType, string> = {
	Checkup: 'icon-[ph--first-aid-bold]',
	Medication: 'icon-[ph--pill-bold]',
	Vaccination: 'icon-[ph--syringe-bold]',
	Deworming: 'icon-[ph--bug-bold]',
	Pregnancy: 'icon-[ph--heart-bold]',
	Birth: 'icon-[ph--baby-bold]',
	Drying: 'icon-[ph--drop-slash-bold]',
	HoofCare: 'icon-[ph--footprints-bold]',
	Castration: 'icon-[ph--scissors-bold]',
	Dehorning: 'icon-[ph--knife-bold]',
	Surgery: 'icon-[ph--bandaids-bold]',
}

/** Only females get these. */
export const FEMALE_ONLY: HealthRecordType[] = ['Pregnancy', 'Birth', 'Drying']

/** Something was given, so ask for its name and whether the milk can be sold. */
export const WITH_PRODUCT: HealthRecordType[] = ['Medication', 'Vaccination', 'Deworming']

export const REPORTED_STATUSES = ['healthy', 'treatment', 'sick', 'critical'] as const

export const isUnwell = (status: HealthStatus): boolean =>
	status === 'sick' || status === 'critical'

/** The colour of an ear tag; none is the yellow of an animal that is well. */
export type TagLook = 'bad' | 'care' | 'gone'

export const lookOf = (status: HealthStatus, noMilkSale: boolean): TagLook | undefined => {
	if (isUnwell(status)) return 'bad'
	return noMilkSale || status === 'treatment' || status === 'withdrawal' ? 'care' : undefined
}

/** What the form offers for "how is it now?" until the person says otherwise. */
export const suggestedStatus = (
	type: HealthRecordType,
	current: HealthStatus
): (typeof REPORTED_STATUSES)[number] => {
	if (type === 'Medication') return 'treatment'
	return current === 'sick' || current === 'critical' || current === 'treatment'
		? current
		: 'healthy'
}

/** Twice a day also says "every 12 hours": that is how the label puts it. */
export const timesPerDayText = (times: number): string =>
	times === 2 ? i18n.t('health.twiceADay') : i18n.t('health.timesADay', { count: times })
