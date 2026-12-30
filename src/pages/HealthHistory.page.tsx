import clsx from 'clsx'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, useParams, useSearchParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useAnimal, useAnimals } from '@/api/hooks'

import { HealthRow } from '@/components/HealthRow'
import { LoadedPage, Page } from '@/components/Page'
import { chipClass, Icon, Row, Section } from '@/components/ui'

import { capitalize, friendlyDate } from '@/lib/format'
import { HEALTH_ICONS } from '@/lib/health'
import { type Birth, birthsOf, byYear, isSickNote } from '@/lib/history'
import type { AnimalDetails, HealthRecord } from '@/types'

const FILTERS = {
	medicines: ({ type }: HealthRecord) => type === 'Medication',
	vaccines: ({ type }: HealthRecord) => type === 'Vaccination',
	dewormings: ({ type }: HealthRecord) => type === 'Deworming',
	sick: isSickNote,
}
export type HealthFilter = keyof typeof FILTERS | 'births'

const Years = <T extends { date?: string }>({
	of,
	children,
}: {
	of: T[]
	children: (item: T, index: number) => ReactNode
}) => {
	const { t } = useTranslation()
	return byYear(of).map(([year, items]) => (
		<Section key={year} title={year || t('history.noDate')}>
			<div className="rows">{items.map(children)}</div>
		</Section>
	))
}

const BirthRow = ({ birth: { date, record, calves }, of }: { birth: Birth; of: string }) => {
	const { t } = useTranslation()
	const numbers = calves.map(({ animalId }) => animalId).join(', ')
	return (
		<Row
			to={
				record
					? generatePath(AppRoutes.EDIT_HEALTH_RECORD, { animalUuid: of, recordUuid: record.uuid })
					: calves[0] && generatePath(AppRoutes.ANIMAL, { animalUuid: calves[0].uuid })
			}
			lead={<Icon icon={HEALTH_ICONS.Birth} className="mx-1 size-8" />}
			title={date ? capitalize(friendlyDate(date)) : t('healthType.Birth')}
			detail={numbers && t('history.calf', { count: calves.length, numbers })}
		/>
	)
}

const History = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const [params, setParams] = useSearchParams()
	const { uuid, healthRecords, gender } = animal
	const births = birthsOf(animal, healthRecords, useAnimals().data ?? [])
	// Only what there is something of.
	const options: HealthFilter[] = [
		...(gender === 'Female' && births.count > 0 ? (['births'] as const) : []),
		...(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).filter((option) =>
			healthRecords.some(FILTERS[option])
		),
	]
	const filter = options.find((option) => option === params.get('show'))

	return (
		<Page
			title={t('history.health', { number: animal.animalId })}
			back={generatePath(AppRoutes.ANIMAL, { animalUuid: uuid })}
		>
			<fieldset className="flex flex-wrap gap-2">
				<legend className="sr-only">{t('history.show')}</legend>
				{([undefined, ...options] as const).map((option) => (
					<button
						key={option ?? 'all'}
						type="button"
						aria-pressed={option === filter}
						className={clsx(chipClass(option === filter), 'px-4')}
						onClick={() => setParams(option ? { show: option } : {}, { replace: true })}
					>
						{t(`history.filter.${option ?? 'all'}`)}
					</button>
				))}
			</fieldset>

			{filter === 'births' ? (
				<>
					<Years of={births.list}>
						{(birth, index) => <BirthRow key={index} birth={birth} of={uuid} />}
					</Years>
					{!!animal.earlierBirths && (
						<p className="mt-6 text-muted">
							{t('history.earlier', { count: animal.earlierBirths })}
						</p>
					)}
				</>
			) : healthRecords.length === 0 ? (
				<p className="py-6 text-muted">{t('animal.noHealth')}</p>
			) : (
				<Years of={filter ? healthRecords.filter(FILTERS[filter]) : healthRecords}>
					{(record) => <HealthRow key={record.uuid} record={record} gender={gender} />}
				</Years>
			)}
		</Page>
	)
}

/** Everything written about the health of one animal, by year. */
export default function HealthHistoryPage() {
	const { t } = useTranslation()
	const { animalUuid } = useParams()
	return (
		<LoadedPage title={t('animal.health')} back={AppRoutes.ANIMALS} query={useAnimal(animalUuid)}>
			{(animal) => <History animal={animal} />}
		</LoadedPage>
	)
}
