import { useTranslation } from 'react-i18next'
import { generatePath, useParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useAnimals } from '@/api/hooks'

import { CalfRow } from '@/components/CalfRow'
import { LoadedPage, Page } from '@/components/Page'
import { Section } from '@/components/ui'

import { calvesOf } from '@/lib/family'
import { byYear } from '@/lib/history'

/** All the calves of a cow or a bull, by the year they were born. */
export default function CalvesPage() {
	const { t } = useTranslation()
	const { animalUuid = '' } = useParams()
	const back = generatePath(AppRoutes.ANIMAL, { animalUuid })
	return (
		<LoadedPage title={t('history.calvesTitle')} back={back} query={useAnimals()}>
			{(herd) => {
				const calves = calvesOf(animalUuid, herd).map((calf) => ({
					calf,
					date: calf.birthDate ?? undefined,
				}))
				const number = herd.find(({ uuid }) => uuid === animalUuid)?.animalId
				return (
					<Page
						title={number ? t('history.calvesOf', { number }) : t('history.calvesTitle')}
						subtitle={t('history.calves', { count: calves.length })}
						back={back}
					>
						{byYear(calves).map(([year, born]) => (
							<Section key={year} title={year || t('history.noDate')}>
								<div className="rows">
									{born.map(({ calf }) => (
										<CalfRow key={calf.uuid} calf={calf} />
									))}
								</div>
							</Section>
						))}
					</Page>
				)
			}}
		</LoadedPage>
	)
}
