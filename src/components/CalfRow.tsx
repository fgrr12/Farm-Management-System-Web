import { useTranslation } from 'react-i18next'
import { generatePath } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { capitalize, friendlyDate } from '@/lib/format'
import type { Animal } from '@/types'
import { EarTag } from './EarTag'
import { useHowItIs } from './StatusText'
import { Row } from './ui'

export const CalfRow = ({ calf }: { calf: Animal }) => {
	const { t } = useTranslation()
	const { look, words } = useHowItIs()(calf)
	return (
		<Row
			to={generatePath(AppRoutes.ANIMAL, { animalUuid: calf.uuid })}
			lead={<EarTag number={calf.animalId} look={look} />}
			title={t(`relation.${calf.gender === 'Male' ? 'Son' : 'Daughter'}`)}
			detail={[calf.birthDate && capitalize(friendlyDate(calf.birthDate)), look && words]
				.filter(Boolean)
				.join(' · ')}
		/>
	)
}
