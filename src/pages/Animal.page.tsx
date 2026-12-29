import clsx from 'clsx'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, useParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { ask, showToast } from '@/store/useUi'

import { useAnimal, useAnimals, useFarm, useMilkRecords, useSave } from '@/api/hooks'

import { EarTag } from '@/components/EarTag'
import { EVENT_ICONS } from '@/components/EventRow'
import { averageOf, Board, everyDay, MilkChart, type MilkDay } from '@/components/MilkChart'
import { LoadedPage, Page } from '@/components/Page'
import { useStatusText } from '@/components/StatusText'
import { Button, ButtonLink, Icon, Row, Section } from '@/components/ui'

import { relativesOf } from '@/lib/family'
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
import { HEALTH_ICONS, isUnwell } from '@/lib/health'
import { photoUrl } from '@/lib/photo'
import { useDesktop } from '@/lib/useDesktop'
import type { AnimalDetails, HealthRecord } from '@/types'

const FIRST = 5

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

/** Shows the first few and leaves the rest one tap away. */
const Few = ({
	children,
	more,
	onAll,
}: {
	children: ReactNode[]
	more: string
	onAll?: () => void
}) => {
	const [all, setAll] = useState(false)
	return (
		<>
			<div className="rows">{all ? children : children.slice(0, FIRST)}</div>
			{children.length > FIRST && !all && (
				<Button
					look="plain"
					className="mt-1 -ml-2"
					onClick={() => {
						setAll(true)
						onAll?.()
					}}
				>
					{more}
				</Button>
			)}
		</>
	)
}

/** Her page brings the latest milkings; the older ones only come when someone asks for them. */
const Milkings = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const unit = useFarm().data?.farm.liquidUnit
	const [all, setAll] = useState(false)
	const older = useMilkRecords(animal.uuid, all)
	const records = older.data ?? animal.productionRecords

	if (records.length === 0) return <p className="py-3 text-muted">{t('animal.noMilk')}</p>
	return (
		<>
			<Few more={t('animal.seeAllMilk')} onAll={() => setAll(true)}>
				{records.map((record) => (
					<Row
						key={record.uuid}
						to={generatePath(AppRoutes.EDIT_MILK_RECORD, {
							animalUuid: animal.uuid,
							recordUuid: record.uuid,
						})}
						title={capitalize(friendlyDate(record.date))}
						detail={record.session && t(`session.${record.session}`)}
						trail={
							<span className="big-number text-3xl">
								{formatNumber(record.quantity)} {unit}
							</span>
						}
					/>
				))}
			</Few>
			{older.isLoading && (
				<p role="status" className="waiting py-3 text-muted">
					{t('actions.loading')}
				</p>
			)}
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
	const statusText = useStatusText()
	const desktop = useDesktop()
	const data = useFarm().data
	const animalUuid = animal.uuid
	const relatives = relativesOf(animal, useAnimals().data ?? [])
	const present = isOnFarm(animal)
	const breed = data?.breeds.find(({ uuid }) => uuid === animal.breedUuid)?.name
	const species = data?.species.find(({ uuid }) => uuid === animal.speciesUuid)?.name
	const date = today()

	const noSaleUntil = waitsUntil(animal.healthRecords, 'withdrawalEndDate')
	const noMeatUntil = waitsUntil(animal.healthRecords, 'meatWithdrawalEndDate')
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

	const recordTitle = (record: HealthRecord) =>
		record.reason || record.medication || t(`healthType.${record.type}`)

	return (
		<Page
			title={t('animal.title', { number: animal.animalId })}
			subtitle={[breed, t(`gender.${animal.gender}`)].filter(Boolean).join(' · ')}
			back={AppRoutes.ANIMALS}
			wide
		>
			<div className="lg:pt-3 xl:flex xl:items-center xl:gap-10">
				<div className="flex items-center gap-5 xl:flex-1">
					<EarTag number={animal.animalId} size={112} gone={!present} />
					<div className="min-w-0">
						<p
							className={clsx(
								'text-2xl leading-tight font-extrabold',
								present && isUnwell(animal.healthStatus) && 'text-bad'
							)}
						>
							{statusText(animal)}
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

					<Section title={t('animal.health')}>
						{animal.healthRecords.length === 0 ? (
							<p className="py-3 text-muted">{t('animal.noHealth')}</p>
						) : (
							<Few more={t('animal.seeAll', { count: animal.healthRecords.length })}>
								{animal.healthRecords.map((record) => (
									<Row
										key={record.uuid}
										to={generatePath(AppRoutes.EDIT_HEALTH_RECORD, {
											animalUuid,
											recordUuid: record.uuid,
										})}
										lead={<Icon icon={HEALTH_ICONS[record.type]} className="mx-1 size-8" />}
										title={recordTitle(record)}
										detail={`${t(`healthType.${record.type}`)} · ${friendlyDate(record.date)}`}
									/>
								))}
							</Few>
						)}
					</Section>

					{animal.gender === 'Female' && (
						<Section title={t('animal.milk')}>
							<Milkings animal={animal} />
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
								[t('animal.fields.birthDate'), animal.birthDate && friendlyDate(animal.birthDate)],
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
								{relatives.map(({ relation, name, animal: relative }) => (
									<Row
										key={relative?.uuid ?? relation}
										to={relative && generatePath(AppRoutes.ANIMAL, { animalUuid: relative.uuid })}
										lead={<EarTag number={name} />}
										title={t(`relation.${relation}`)}
										detail={
											relative
												? data?.breeds.find(({ uuid }) => uuid === relative.breedUuid)?.name
												: `${name} · ${t('family.outside')}`
										}
									/>
								))}
							</div>
						)}
						<ButtonLink
							to={generatePath(AppRoutes.FAMILY, { animalUuid })}
							look="plain"
							className="-ml-2"
						>
							{relatives.length > 0 ? t('family.change') : t('family.add')}
						</ButtonLink>
					</Section>

					<Section title={t('animal.other')}>
						<div className="flex flex-col gap-3">
							<Button
								look="outline"
								icon="icon-[ph--share-network-bold]"
								onClick={() => share(animal, t('animal.linkCopied'))}
							>
								{t('animal.share')}
							</Button>
							{present && animal.officialId && (
								<Button look="outline" icon="icon-[ph--tag-bold]" busy={saving} onClick={reportTag}>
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
					</Section>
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
