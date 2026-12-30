import clsx from 'clsx'
import dayjs from 'dayjs'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, useParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { ask, showToast } from '@/store/useUi'

import { useAnimal, useAnimals, useFarm, useSave } from '@/api/hooks'

import { CalfRow } from '@/components/CalfRow'
import { EarTag } from '@/components/EarTag'
import { EVENT_ICONS } from '@/components/EventRow'
import { MoreFields } from '@/components/fields'
import { HealthRow } from '@/components/HealthRow'
import { averageOf, Board, everyDay, MilkChart, type MilkDay } from '@/components/MilkChart'
import { LoadedPage, Page } from '@/components/Page'
import { useHowItIs } from '@/components/StatusText'
import { Button, ButtonLink, Icon, Row, Section } from '@/components/ui'

import { calvesOf, relativesOf } from '@/lib/family'
import {
	addDays,
	ageOf,
	capitalize,
	formatNumber,
	friendlyDate,
	isOnFarm,
	today,
	waitsUntil,
	weightUnit,
} from '@/lib/format'
import { birthsOf, groupBy, sicknessesOf } from '@/lib/history'
import { photoUrl } from '@/lib/photo'
import { useDesktop } from '@/lib/useDesktop'
import type { AnimalDetails } from '@/types'
import type { HealthFilter } from './HealthHistory.page'

/** Notes and calves the page itself shows, so that it is as long for an old cow as for a new one. */
const FIRST = 3
/** Before this age it is no news that a heifer has not calved. */
const GROWN_MONTHS = 24

export const Facts = ({ facts }: { facts: [string, ReactNode][] }) => (
	<dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-2">
		{facts
			.filter(([, value]) => value)
			.map(([name, value]) => (
				<div key={name} className="border-b border-line py-2.5">
					<dt className="text-[0.94rem] text-muted">{name}</dt>
					<dd className="font-bold break-words">{value}</dd>
				</div>
			))}
	</dl>
)

/** What she gave last and what she usually gives; the rest is one tap away. */
const Milk = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const unit = useFarm().data?.farm.liquidUnit ?? 'L'
	const days = groupBy(animal.productionRecords, ({ date }) => date.slice(0, 10)).map(
		([date, milkings]) => ({
			date,
			total: milkings.reduce((sum, { quantity }) => sum + quantity, 0),
		})
	)
	const [last] = days
	if (!last) return <p className="py-3 text-muted">{t('animal.noMilk')}</p>

	const usual = averageOf(days.filter(({ date }) => date > addDays(last.date, -14)))
	return (
		<>
			<div className="border-b border-line">
				<Row
					title={capitalize(friendlyDate(last.date))}
					detail={usual && t('history.perDay', { amount: `${formatNumber(usual)} ${unit}` })}
					trail={
						<span className="big-number text-3xl whitespace-nowrap">
							{formatNumber(last.total)} {unit}
						</span>
					}
				/>
			</div>
			<ButtonLink
				to={generatePath(AppRoutes.MILK_HISTORY, { animalUuid: animal.uuid })}
				look="plain"
				className="-ml-2"
			>
				{t('history.allMilk')}
			</ButtonLink>
		</>
	)
}

/** Her last two weeks of milk, for whoever has room to see them. */
const MilkBoard = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const unit = useFarm().data?.farm.liquidUnit ?? 'L'
	const to = today()
	const from = addDays(to, -13)
	const days = new Map<string, MilkDay>()
	for (const { date, quantity } of animal.productionRecords) {
		const day = date.slice(0, 10)
		if (day >= from) days.set(day, { date: day, total: (days.get(day)?.total ?? 0) + quantity })
	}
	if (days.size < 2) return null
	const milked = [...days.values()]

	return (
		<Board className="mt-8">
			<h2 className="mb-6 text-lg font-bold">{t('milk.cow')}</h2>
			<MilkChart days={everyDay(from, to, milked)} unit={unit} average={averageOf(milked)} />
		</Board>
	)
}

/** What someone would otherwise count by hand: births, calves and how often it has been sick. */
const Summary = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const herd = useAnimals().data ?? []
	const { healthRecords, gender, birthDate } = animal
	const births = birthsOf(animal, healthRecords, herd)
	const calves = herd.filter(({ fatherUuid }) => fatherUuid === animal.uuid).length
	const sicknesses = sicknessesOf(healthRecords)
	const medicines = healthRecords.filter(({ type }) => type === 'Medication')

	const ago = (date: string) =>
		date.slice(0, 10) >= today() ? t('dates.today') : t('history.ago', { age: ageOf(date) })
	const isGrown = !birthDate || dayjs().diff(birthDate, 'month') >= GROWN_MONTHS

	const healthOnly = (show: HealthFilter) =>
		`${generatePath(AppRoutes.HEALTH_HISTORY, { animalUuid: animal.uuid })}?show=${show}`

	const lines: { fact: string; to?: string; more?: (string | false | undefined)[] }[] = []
	if (gender === 'Male') {
		if (calves > 0) {
			lines.push({
				fact: t('history.calves', { count: calves }),
				to: generatePath(AppRoutes.CALVES, { animalUuid: animal.uuid }),
			})
		}
	} else if (births.count > 0) {
		lines.push({
			fact: t('history.births', { count: births.count }),
			to: healthOnly('births'),
			more: [
				births.last && t('history.lastBirth', { when: ago(births.last) }),
				!!births.apart && t('history.apart', { months: t('age.months', { count: births.apart }) }),
			],
		})
	} else if (isGrown) lines.push({ fact: t('history.noBirths') })
	if (sicknesses.last) {
		lines.push({
			fact: t('history.sick', { count: sicknesses.count }),
			to: healthOnly('sick'),
			more: [t('history.lastTime', { when: ago(sicknesses.last) })],
		})
	}
	if (medicines[0]) {
		lines.push({
			fact: t('history.medicine', { count: medicines.length }),
			to: healthOnly('medicines'),
			more: [t('history.lastTime', { when: ago(medicines[0].date) })],
		})
	}
	if (lines.length === 0) return null

	return (
		<Section title={t('history.title')}>
			<div className="rows">
				{lines.map(({ fact, to, more = [] }) => (
					<Row
						key={fact}
						to={to}
						title={fact}
						detail={capitalize(more.filter(Boolean).join(' · '))}
					/>
				))}
			</div>
		</Section>
	)
}

const share = async (animal: AnimalDetails, copied: string) => {
	const url = `${location.origin}${generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })}`
	if (navigator.share) {
		// Closing the share sheet rejects; that is an answer, not an error.
		await navigator.share({ title: animal.animalId, url }).catch(() => {})
	} else {
		await navigator.clipboard.writeText(url)
		showToast(copied)
	}
}

const Details = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const howItIs = useHowItIs()
	const { look: listed, words } = howItIs(animal)
	const desktop = useDesktop()
	const data = useFarm().data
	const animalUuid = animal.uuid
	const herd = useAnimals().data ?? []
	const relatives = relativesOf(animal, herd)
	const parents = relatives.filter(({ relation }) => relation === 'Mother' || relation === 'Father')
	const calves = calvesOf(animalUuid, herd)
	const present = isOnFarm(animal)
	const breed = data?.breeds.find(({ uuid }) => uuid === animal.breedUuid)?.name
	const species = data?.species.find(({ uuid }) => uuid === animal.speciesUuid)?.name
	const date = today()

	const noSaleUntil = waitsUntil(animal.healthRecords, 'withdrawalEndDate')
	const noMeatUntil = waitsUntil(animal.healthRecords, 'meatWithdrawalEndDate')
	// Her own notes know it even if the first screen has not been read today.
	const look = listed ?? (noSaleUntil ? 'care' : undefined)
	const goneOn = animal.deathDate || animal.soldDate || animal.lostDate

	const { save, saving } = useSave()
	/** Decree 44336 gives 5 working days: counting all of them is never late. */
	const reportTag = async () => {
		const dueDate = addDays(date, 5)
		const sure = await ask({
			title: t('animal.tagQuestion'),
			message: t('animal.tagMessage', { date: friendlyDate(dueDate) }),
			accept: t('animal.tagAccept'),
		})
		if (!sure) return
		const title = t('animal.tagTask', { number: animal.animalId })
		const description = t('animal.tagTaskMore', { officialId: animal.officialId })
		await save(
			{
				fn: 'tasks',
				operation: 'upsertTask',
				params: { task: { title, description, dueDate, priority: 'high' } },
			},
			t('tasks.saved')
		)
	}

	return (
		<Page
			title={t('animal.title', { number: animal.animalId })}
			subtitle={[breed, t(`gender.${animal.gender}`)].filter(Boolean).join(' · ')}
			back={AppRoutes.ANIMALS}
			wide
		>
			<div className="lg:pt-3 xl:flex xl:items-center xl:gap-10">
				<div className="flex items-center gap-5 xl:flex-1">
					<EarTag number={animal.animalId} size={112} look={look} />
					<div className="min-w-0">
						<p
							className={clsx(
								'text-2xl leading-tight font-extrabold',
								look === 'bad' && 'text-bad'
							)}
						>
							{words}
						</p>
						{goneOn && <p className="text-muted">{capitalize(friendlyDate(goneOn))}</p>}
						{present && noSaleUntil && (
							<p className="font-bold text-bad">
								{t('today.noMilkUntil', { date: friendlyDate(noSaleUntil) })}
							</p>
						)}
						{present && noMeatUntil && (
							<p className="font-bold text-bad">
								{t('animal.noMeatUntil', { date: friendlyDate(noMeatUntil) })}
							</p>
						)}
						{animal.birthDate && present && (
							<p className="text-lg">{t('animal.age', { age: ageOf(animal.birthDate) })}</p>
						)}
					</div>
				</div>

				{present && (
					<div className="mt-5 grid gap-3 sm:grid-cols-2 xl:mt-0">
						<ButtonLink
							to={generatePath(AppRoutes.ADD_HEALTH_RECORD, { animalUuid })}
							big
							icon="icon-[ph--first-aid-bold]"
						>
							{t('animal.addHealth')}
						</ButtonLink>
						<ButtonLink
							to={generatePath(AppRoutes.EDIT_ANIMAL, { animalUuid })}
							look="outline"
							big
							icon="icon-[ph--pencil-simple-bold]"
						>
							{t('animal.edit')}
						</ButtonLink>
					</div>
				)}
			</div>

			<div className="lg:grid lg:grid-cols-2 lg:gap-x-12 xl:grid-cols-[3fr_2fr]">
				<div>
					{desktop && animal.gender === 'Female' && <MilkBoard animal={animal} />}
					{animal.expected.length > 0 && present && (
						<Section title={t('animal.expected')}>
							<div className="rows">
								{animal.expected.map((event) => (
									<Row
										key={event.uuid}
										to={generatePath(AppRoutes.EDIT_EVENT, { eventUuid: event.uuid })}
										lead={<Icon icon={EVENT_ICONS[event.type]} className="mx-1 size-8" />}
										title={t(`animal.expects.${event.type as 'birth'}`)}
										bad={event.date < date}
										detail={
											event.date < date
												? t('animal.wasExpected', { date: friendlyDate(event.date) })
												: capitalize(friendlyDate(event.date))
										}
									/>
								))}
							</div>
						</Section>
					)}

					<Summary animal={animal} />

					<Section title={t('animal.health')}>
						{animal.healthRecords.length === 0 ? (
							<p className="py-3 text-muted">{t('animal.noHealth')}</p>
						) : (
							<div className="rows">
								{animal.healthRecords.slice(0, FIRST).map((record) => (
									<HealthRow key={record.uuid} record={record} gender={animal.gender} />
								))}
							</div>
						)}
						{animal.healthRecords.length > FIRST && (
							<ButtonLink
								to={generatePath(AppRoutes.HEALTH_HISTORY, { animalUuid })}
								look="plain"
								className="-ml-2"
							>
								{t('history.allHealth', { count: animal.healthRecords.length })}
							</ButtonLink>
						)}
					</Section>

					{animal.gender === 'Female' && (
						<Section title={t('animal.milk')}>
							<Milk animal={animal} />
						</Section>
					)}
				</div>

				<div>
					{animal.picture && (
						<img
							src={photoUrl(animal.picture)}
							alt={t('animal.photoOf', { number: animal.animalId })}
							className="mt-8 max-h-96 w-full rounded-control bg-panel object-contain"
						/>
					)}
					<Section title={t('animal.data')}>
						<Facts
							facts={[
								[t('animal.fields.officialId'), animal.officialId],
								[t('animal.fields.species'), species],
								[t('animal.fields.breed'), breed],
								[t('animal.fields.color'), animal.color],
								[
									t('animal.fields.weight'),
									animal.weight > 0 && `${formatNumber(animal.weight)} ${weightUnit(data?.farm)}`,
								],
								[
									t('animal.fields.birthDate'),
									animal.birthDate && (
										<>
											{friendlyDate(animal.birthDate)}{' '}
											<span className="font-normal whitespace-nowrap text-muted">
												({ageOf(animal.birthDate, goneOn)})
											</span>
										</>
									),
								],
								[
									t('animal.fields.purchaseDate'),
									animal.purchaseDate && friendlyDate(animal.purchaseDate),
								],
								[t('animal.fields.origin'), animal.origin],
							]}
						/>
					</Section>

					<Section title={t('animal.family')}>
						{relatives.length > 0 && (
							<div className="rows">
								{parents.map(({ relation, name, animal: parent }) => (
									<Row
										key={relation}
										to={parent && generatePath(AppRoutes.ANIMAL, { animalUuid: parent.uuid })}
										lead={<EarTag number={name} look={parent && howItIs(parent).look} />}
										title={t(`relation.${relation}`)}
										detail={
											parent
												? data?.breeds.find(({ uuid }) => uuid === parent.breedUuid)?.name
												: `${name} · ${t('family.outside')}`
										}
									/>
								))}
								{calves.slice(0, FIRST).map((calf) => (
									<CalfRow key={calf.uuid} calf={calf} />
								))}
							</div>
						)}
						<div className="flex flex-col items-start">
							{calves.length > FIRST && (
								<ButtonLink
									to={generatePath(AppRoutes.CALVES, { animalUuid })}
									look="plain"
									className="-ml-2"
								>
									{t('history.allCalves', { count: calves.length })}
								</ButtonLink>
							)}
							<ButtonLink
								to={generatePath(AppRoutes.FAMILY, { animalUuid })}
								look="plain"
								className="-ml-2"
							>
								{relatives.length > 0 ? t('family.change') : t('family.add')}
							</ButtonLink>
						</div>
					</Section>

					<div className="mt-9">
						<MoreFields title={t('animal.other')}>
							<div className="flex flex-col gap-3">
								<Button
									look="outline"
									icon="icon-[ph--share-network-bold]"
									onClick={() => share(animal, t('animal.linkCopied'))}
								>
									{t('animal.share')}
								</Button>
								{present && animal.officialId && (
									<Button
										look="outline"
										icon="icon-[ph--tag-bold]"
										busy={saving}
										onClick={reportTag}
									>
										{t('animal.tagDamaged')}
									</Button>
								)}
								<ButtonLink
									to={generatePath(AppRoutes.LEAVE_FARM, { animalUuid })}
									look="outline"
									icon="icon-[ph--door-open-bold]"
								>
									{present ? t('leave.title') : t('leave.back')}
								</ButtonLink>
							</div>
						</MoreFields>
					</div>
				</div>
			</div>
		</Page>
	)
}

export default function AnimalPage() {
	const { t } = useTranslation()
	const { animalUuid } = useParams()
	return (
		<LoadedPage title={t('animals.title')} back={AppRoutes.ANIMALS} query={useAnimal(animalUuid)}>
			{(animal) => <Details animal={animal} />}
		</LoadedPage>
	)
}
