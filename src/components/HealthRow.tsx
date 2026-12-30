import { useTranslation } from 'react-i18next'
import { generatePath } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { capitalize, friendlyDate } from '@/lib/format'
import { HEALTH_ICONS } from '@/lib/health'
import type { Gender, HealthRecord } from '@/types'
import { Icon, Row } from './ui'

/** One health note of an animal; opens to be read or corrected. */
export const HealthRow = ({ record, gender }: { record: HealthRecord; gender: Gender }) => {
	const { t } = useTranslation()
	const { uuid, animalUuid, type, date, reason, medication, healthStatus } = record
	const kind = t(`healthType.${type}`)
	const title =
		reason ||
		medication ||
		// Said by voice with nothing else: "it is sick".
		(healthStatus &&
			t(`status.${healthStatus}`, { context: gender === 'Male' ? 'male' : undefined })) ||
		kind

	return (
		<Row
			to={generatePath(AppRoutes.EDIT_HEALTH_RECORD, { animalUuid, recordUuid: uuid })}
			lead={<Icon icon={HEALTH_ICONS[type]} className="mx-1 size-8" />}
			title={title}
			detail={capitalize([title !== kind && kind, friendlyDate(date)].filter(Boolean).join(' · '))}
		/>
	)
}
