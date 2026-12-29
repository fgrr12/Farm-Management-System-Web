import clsx from 'clsx'
import { useTranslation } from 'react-i18next'
import { generatePath, useSearchParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useAnimals, useToday } from '@/api/hooks'

import { SearchBox, useAnimalSearch } from '@/components/AnimalPicker'
import { EarTag } from '@/components/EarTag'
import { HerdTable } from '@/components/HerdTable'
import { Page } from '@/components/Page'
import { useStatusText } from '@/components/StatusText'
import { Button, ButtonLink, chipClass, Empty, Loaded, Row } from '@/components/ui'

import { isOnFarm, today } from '@/lib/format'
import { isUnwell } from '@/lib/health'
import { withoutOfficialTag } from '@/lib/herd'
import { useDesktop } from '@/lib/useDesktop'
import type { Animal } from '@/types'

const FILTERS = {
	all: (herd: Animal[]) => herd.filter(isOnFarm),
	attention: (herd: Animal[], noMilkSale: Set<string>) =>
		herd.filter(
			(animal) =>
				isOnFarm(animal) &&
				(!['healthy', 'unknown'].includes(animal.healthStatus) || noMilkSale.has(animal.uuid))
		),
	females: (herd: Animal[]) =>
		herd.filter((animal) => isOnFarm(animal) && animal.gender === 'Female'),
	males: (herd: Animal[]) => herd.filter((animal) => isOnFarm(animal) && animal.gender === 'Male'),
	untagged: withoutOfficialTag,
	gone: (herd: Animal[]) => herd.filter((animal) => !isOnFarm(animal)),
}
type Filter = keyof typeof FILTERS

const List = ({ animals }: { animals: Animal[] }) => {
	const { t } = useTranslation()
	const statusText = useStatusText()
	// The ones the first screen also lists: well again, but with medicine still in the milk.
	const noMilkSale = new Set(
		useToday(today())
			.data?.attention.filter(({ withdrawalEndDate }) => withdrawalEndDate)
			.map(({ animalUuid }) => animalUuid)
	)
	const wordsFor = (animal: Animal) =>
		isOnFarm(animal) && animal.healthStatus === 'healthy' && noMilkSale.has(animal.uuid)
			? t('today.noMilkSale')
			: statusText(animal)
	const desktop = useDesktop()
	const [params, setParams] = useSearchParams()
	const chosen = params.get('show') as Filter
	const filter = chosen in FILTERS ? chosen : 'all'
	const { text, setText, found, breedOf } = useAnimalSearch(FILTERS[filter](animals, noMilkSale))

	const show = (option: Filter) =>
		setParams(option === 'all' ? {} : { show: option }, { replace: true })
	// Sold and dead ones are looked up now and then: their button is at the end of the list.
	const isShown = (option: Filter) =>
		option === filter ||
		(option === 'untagged' ? desktop && withoutOfficialTag(animals).length > 0 : option !== 'gone')

	if (animals.length === 0) {
		return (
			<Empty icon="icon-[ph--cow-bold]" title={t('today.start')}>
				<ButtonLink to={AppRoutes.ADD_ANIMAL} big icon="icon-[ph--plus-bold]">
					{t('animals.add')}
				</ButtonLink>
			</Empty>
		)
	}

	return (
		<>
			<div className="flex gap-2.5">
				<div className="min-w-0 flex-1">
					<SearchBox value={text} onChange={setText} placeholder={t('animals.searchShort')} />
				</div>
				<ButtonLink
					to={AppRoutes.ADD_ANIMAL}
					look="outline"
					icon="icon-[ph--plus-bold]"
					className="!gap-1.5 !px-3.5"
				>
					{t('animals.addShort')}
				</ButtonLink>
			</div>
			<fieldset className="mt-2.5 flex flex-wrap gap-1 sm:gap-2">
				<legend className="sr-only">{t('animals.show')}</legend>
				{(Object.keys(FILTERS) as Filter[]).filter(isShown).map((option) => (
					<button
						key={option}
						type="button"
						aria-pressed={option === filter}
						onClick={() => show(option)}
						className={clsx(
							chipClass(option === filter),
							'grow px-1.5 text-[0.9rem] sm:grow-0 sm:px-4 sm:text-base'
						)}
					>
						{t(`animals.filter.${option}`)}
						{desktop && (
							<span className="ml-2 font-medium">
								{FILTERS[option](animals, noMilkSale).length}
							</span>
						)}
					</button>
				))}
			</fieldset>

			{found.length === 0 ? (
				<Empty
					icon="icon-[ph--magnifying-glass-bold]"
					title={text ? t('animals.notFound', { text }) : t('animals.none')}
				/>
			) : desktop ? (
				<HerdTable animals={found} breedOf={breedOf} statusText={wordsFor} />
			) : (
				<div className="rows rows-long mt-2">
					{found.map((animal) => (
						<Row
							key={animal.uuid}
							to={generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })}
							lead={<EarTag number={animal.animalId} gone={!isOnFarm(animal)} />}
							title={[breedOf(animal), t(`gender.${animal.gender}`)].filter(Boolean).join(' · ')}
							detail={wordsFor(animal)}
							bad={isOnFarm(animal) && isUnwell(animal.healthStatus)}
						/>
					))}
				</div>
			)}
			{filter !== 'gone' && FILTERS.gone(animals).length > 0 && (
				<Button
					look="outline"
					className="mt-6 w-full sm:w-auto"
					onClick={() => {
						show('gone')
						window.scrollTo(0, 0)
					}}
				>
					{t('animals.seeGone')}
				</Button>
			)}
		</>
	)
}

export default function AnimalsPage() {
	const { t } = useTranslation()
	const query = useAnimals()
	const count = query.data?.filter(isOnFarm).length

	return (
		<Page
			title={t('animals.title')}
			subtitle={count !== undefined && t('animals.count', { count })}
			wide
		>
			<Loaded query={query}>{(animals) => <List animals={animals} />}</Loaded>
		</Page>
	)
}
