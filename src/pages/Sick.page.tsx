import { useTranslation } from 'react-i18next'
import { generatePath, useNavigate } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { AnimalPicker } from '@/components/AnimalPicker'
import { Page } from '@/components/Page'

export default function SickPage() {
	const { t } = useTranslation()
	const navigate = useNavigate()

	return (
		<Page title={t('sick.title')} subtitle={t('sick.help')} back={AppRoutes.TODAY}>
			<AnimalPicker
				onPick={({ uuid }) =>
					navigate(
						`${generatePath(AppRoutes.ADD_HEALTH_RECORD, { animalUuid: uuid })}?type=Checkup&status=sick`
					)
				}
			/>
		</Page>
	)
}
