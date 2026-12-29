import clsx from 'clsx'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, useParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { showToast } from '@/store/useUi'

import { useAnimal, useAnimals, useFarm } from '@/api/hooks'

import { EarTag } from '@/components/EarTag'
import { LoadedPage, Page } from '@/components/Page'
import { useStatusText } from '@/components/StatusText'
import { Button, ButtonLink, Icon, Row, Section } from '@/components/ui'

import {
	ageOf,
	capitalize,
	formatNumber,
	friendlyDate,
	isOnFarm,
	today,
	weightUnit,
} from '@/lib/format'
import { HEALTH_ICONS, isUnwell } from '@/lib/health'
import { photoUrl } from '@/lib/photo'
import type { AnimalDetails, HealthRecord } from '@/types'

const FIRST = 5

export const Facts = ({ facts }: { facts: [string, ReactNode][] }) => (
	<dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-3">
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
const Few = ({ children, more }: { children: ReactNode[]; more: string }) => {
	const [all, setAll] = useState(false)
	return (
		<>
			<div className="rows">{all ? children : children.slice(0, FIRST)}</div>
			{children.length > FIRST && !all && (
				<Button look="plain" className="mt-1 -ml-2" onClick={() => setAll(true)}>
					{more}
				</Button>
			)}
		</>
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
	const data = useFarm().data
	const animalUuid = animal.uuid
	// Relatives from outside the farm have no page to open.
	const ours = new Set(useAnimals().data?.map(({ uuid }) => uuid))
	const present = isOnFarm(animal)
	const breed = data?.breeds.find(({ uuid }) => uuid === animal.breedUuid)?.name
	const species = data?.species.find(({ uuid }) => uuid === animal.speciesUuid)?.name
	const date = today()

	// Births and dryings the system expects are stored as records of a day that has not come.
	const past = animal.healthRecords.filter((record) => record.date <= date)
	const expected = animal.healthRecords.filter((record) => record.date > date)
	const noSaleUntil = past
		.map(({ withdrawalEndDate }) => withdrawalEndDate ?? '')
		.filter((end) => end >= date)
		.sort()
		.at(-1)

	const recordTitle = (record: HealthRecord) =>
		record.reason || record.medication || t(`healthType.${record.type}`)

	const relatives = [
		...animal.relatedAnimals.parents.map(({ uuid, parent }) => ({ uuid, ...parent })),
		...animal.relatedAnimals.children.map(({ uuid, child }) => ({ uuid, ...child })),
	]

	return (
		<Page
			title={t('animal.title', { number: animal.animalId })}
			subtitle={[breed, t(`gender.${animal.gender}`)].filter(Boolean).join(' · ')}
			back={AppRoutes.ANIMALS}
			wide
		>
			<div className="flex items-center gap-5">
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
					{(animal.soldDate || animal.deathDate) && (
						<p className="text-muted">
							{capitalize(friendlyDate((animal.deathDate || animal.soldDate)!))}
						</p>
					)}
					{present && noSaleUntil && (
						<p className="font-bold text-bad">
							{t('today.noMilkUntil', { date: friendlyDate(noSaleUntil) })}
						</p>
					)}
					{animal.birthDate && present && (
						<p className="text-lg">{t('animal.age', { age: ageOf(animal.birthDate) })}</p>
					)}
				</div>
			</div>

			{present && (
				<div className="mt-5 grid gap-3 sm:grid-cols-2">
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

			<div className="lg:grid lg:grid-cols-2 lg:gap-x-12">
				<div>
					{expected.length > 0 && present && (
						<Section title={t('animal.expected')}>
							<div className="rows">
								{expected.map((record) => (
									<Row
										key={record.uuid}
										lead={<Icon icon={HEALTH_ICONS[record.type]} className="mx-1 size-8" />}
										title={t(`healthType.${record.type}`)}
										detail={capitalize(friendlyDate(record.date))}
									/>
								))}
							</div>
						</Section>
					)}

					<Section title={t('animal.health')}>
						{past.length === 0 ? (
							<p className="py-3 text-muted">{t('animal.noHealth')}</p>
						) : (
							<Few more={t('animal.seeAll', { count: past.length })}>
								{past.map((record) => (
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
							{animal.productionRecords.length === 0 ? (
								<p className="py-3 text-muted">{t('animal.noMilk')}</p>
							) : (
								<Few more={t('animal.seeAll', { count: animal.productionRecords.length })}>
									{animal.productionRecords.map((record) => (
										<Row
											key={record.uuid}
											to={generatePath(AppRoutes.EDIT_MILK_RECORD, {
												animalUuid,
												recordUuid: record.uuid,
											})}
											title={capitalize(friendlyDate(record.date))}
											detail={record.session && t(`session.${record.session}`)}
											trail={
												<span className="big-number text-3xl">
													{formatNumber(record.quantity)} {data?.farm.liquidUnit}
												</span>
											}
										/>
									))}
								</Few>
							)}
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
								{relatives.map((relative) => (
									<Row
										key={relative.uuid}
										to={
											ours.has(relative.animalUuid)
												? generatePath(AppRoutes.ANIMAL, { animalUuid: relative.animalUuid })
												: undefined
										}
										lead={<EarTag number={relative.animalId} />}
										title={t(`relation.${relative.relation}`)}
										detail={relative.breed}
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
