import clsx from 'clsx'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, Link } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useAnimals, useDailyMilk, useFarm, useToday } from '@/api/hooks'

import { EarTag } from '@/components/EarTag'
import { EventRow } from '@/components/EventRow'
import { averageOf, Board, everyDay, MilkChart } from '@/components/MilkChart'
import { MilkingDrafts } from '@/components/MilkingDrafts'
import { Page } from '@/components/Page'
import { TaskList } from '@/components/TaskList'
import { ButtonLink, Empty, Icon, Loaded, Row, Section } from '@/components/ui'

import {
	addDays,
	capitalize,
	countBreeds,
	formatNumber,
	friendlyDate,
	isOnFarm,
	today,
} from '@/lib/format'
import { lookOf } from '@/lib/health'
import { withoutOfficialTag } from '@/lib/herd'
import { useDesktop } from '@/lib/useDesktop'
import type { AttentionItem, TodaySummary } from '@/types'

const Attention = ({ item }: { item: AttentionItem }) => {
	const { t } = useTranslation()
	const { healthStatus, withdrawalEndDate, since } = item
	const gender = useAnimals().data?.find(({ uuid }) => uuid === item.animalUuid)?.gender
	const status = t(`status.${healthStatus}`, { context: gender === 'Male' ? 'male' : undefined })
	const isSick = !['healthy', 'withdrawal', 'unknown'].includes(healthStatus)
	const until = withdrawalEndDate ? friendlyDate(withdrawalEndDate) : null
	const tag = <EarTag number={item.animalId} look={lookOf(healthStatus, !!until)} />

	if (!isSick) {
		return (
			<Row
				to={generatePath(AppRoutes.ANIMAL, { animalUuid: item.animalUuid })}
				lead={tag}
				title={t('today.noMilkSale')}
				detail={until && t('today.until', { date: until })}
			/>
		)
	}

	return (
		<Row
			to={generatePath(AppRoutes.ANIMAL, { animalUuid: item.animalUuid })}
			lead={tag}
			title={item.reason || status}
			bad={healthStatus !== 'treatment'}
			detail={
				<>
					{status}
					{since && ` · ${t('today.since', { date: friendlyDate(since) })}`}
					{until && (
						<span className="block font-bold text-bad">
							{t('today.noMilkUntil', { date: until })}
						</span>
					)}
				</>
			}
		/>
	)
}

/** Today's milk in words, or yesterday's until someone milks. */
const useMilkWords = (milk: TodaySummary['milk']) => {
	const { t } = useTranslation()
	const unit = useFarm().data?.farm.liquidUnit ?? 'L'
	const started = milk.today.cows > 0
	const { total, withheld } = started ? milk.today : milk.yesterday
	const missing = milk.yesterday.cows - milk.today.cows
	return {
		unit,
		title: started ? t('today.milk') : t('today.milkYesterday'),
		amount: `${formatNumber(total)} ${unit}`,
		detail: !started
			? t('today.notMilkedYet')
			: missing > 0
				? t('today.cowsMissing', { count: missing })
				: t('today.cowsDone', { count: milk.today.cows }),
		notForSale:
			withheld > 0 && t('milk.notForSale', { amount: `${formatNumber(withheld)} ${unit}` }),
	}
}

const Milk = ({ milk }: { milk: TodaySummary['milk'] }) => {
	const { title, amount, detail, notForSale } = useMilkWords(milk)
	if (milk.today.cows === 0 && milk.yesterday.cows === 0) return null

	return (
		<Link
			to={AppRoutes.MILK}
			className="mt-3.5 flex items-center justify-between gap-4 rounded-control bg-panel px-4 py-3 hover:bg-line"
		>
			<span>
				<span className="block text-lg font-bold">{title}</span>
				<span className="block text-muted">{detail}</span>
				{notForSale && <span className="block font-bold text-bad">{notForSale}</span>}
			</span>
			<span className="big-number text-5xl whitespace-nowrap">{amount}</span>
		</Link>
	)
}

/** The same on a computer, with the two weeks before it. */
const MilkBoard = ({ milk }: { milk: TodaySummary['milk'] }) => {
	const { t } = useTranslation()
	const { unit, title, amount, detail, notForSale } = useMilkWords(milk)
	const date = today()
	const from = addDays(date, -13)
	const { data, isLoading } = useDailyMilk(from, date)

	return (
		<Board>
			<div className="mb-6 flex items-start justify-between gap-6">
				<div>
					<h2 className="text-lg font-bold">{title}</h2>
					<p className="big-number my-1 text-6xl">{amount}</p>
					<p className="text-on-bar-muted">{[detail, notForSale].filter(Boolean).join(' · ')}</p>
				</div>
				<Link
					to={AppRoutes.MILK}
					className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-bold hover:bg-white/10"
				>
					{t('milk.seeMonth')}
					<Icon icon="icon-[ph--caret-right-bold]" className="size-5" />
				</Link>
			</div>
			{isLoading && <div className="waiting h-64 rounded-lg bg-white/5" />}
			{data && data.length > 0 && (
				<MilkChart days={everyDay(from, date, data)} unit={unit} average={averageOf(data)} />
			)}
		</Board>
	)
}

/** How many there are of each, for whoever has room to see it. */
const Herd = () => {
	const { t } = useTranslation()
	const breeds = useFarm().data?.breeds
	const animals = useAnimals().data
	if (!animals) return null
	const herd = animals.filter(isOnFarm)
	const untagged = withoutOfficialTag(animals).length
	const lines = [
		{
			name: t('animals.filter.females'),
			count: herd.filter(({ gender }) => gender === 'Female').length,
			show: 'females',
		},
		{
			name: t('animals.filter.males'),
			count: herd.filter(({ gender }) => gender === 'Male').length,
			show: 'males',
		},
		{ name: t('animals.filter.untagged'), count: untagged, show: 'untagged' },
	].filter(({ count }) => count > 0)

	return (
		<Section title={t('today.herd', { count: herd.length })}>
			<ul className="rows">
				{lines.map(({ name, count, show }) => (
					<li key={show}>
						<Link
							to={`${AppRoutes.ANIMALS}?show=${show}`}
							className="flex min-h-12 items-center gap-3 font-bold hover:bg-panel"
						>
							<span className="flex-1">{name}</span>
							<span className="big-number text-2xl">{count}</span>
							<Icon icon="icon-[ph--caret-right-bold]" className="size-5" />
						</Link>
					</li>
				))}
			</ul>
			<p className="mt-3 text-muted">
				{countBreeds(herd)
					.map(([uuid, count]) => [breeds?.find((breed) => breed.uuid === uuid)?.name, count])
					.filter(([name]) => name)
					.map(([name, count]) => `${count}\u00a0${name}`)
					.join(' · ')}
			</p>
		</Section>
	)
}

/** A computer: the milk board first, or no gap for it on a farm that has not milked lately. */
const Desktop = ({
	milk,
	actions,
	lists,
}: {
	milk: TodaySummary['milk']
	actions: ReactNode
	lists: ReactNode
}) => {
	const date = today()
	const lately = useDailyMilk(addDays(date, -13), date).data
	const milked = milk.today.cows > 0 || milk.yesterday.cows > 0 || !!lately?.length

	return (
		<div className={clsx('grid grid-cols-2 gap-x-10 xl:grid-cols-3', milked ? 'pt-3' : '-mt-4')}>
			{milked && (
				<div className="col-span-2">
					<MilkBoard milk={milk} />
				</div>
			)}
			<div
				className={
					milked ? 'col-span-2 grid grid-cols-2 gap-x-10 xl:col-span-1 xl:block' : 'contents'
				}
			>
				<div className={milked ? 'mt-6 xl:mt-0' : 'mt-8'}>{actions}</div>
				<Herd />
			</div>
			{lists}
		</div>
	)
}

const Content = ({ summary }: { summary: TodaySummary }) => {
	const { t } = useTranslation()
	const desktop = useDesktop()

	if (summary.animalCount === 0) {
		return (
			<Empty icon="icon-[ph--cow-bold]" title={t('today.start')}>
				<ButtonLink to={AppRoutes.ADD_ANIMAL} big icon="icon-[ph--plus-bold]">
					{t('animals.add')}
				</ButtonLink>
			</Empty>
		)
	}

	const actions = (
		<>
			<ButtonLink
				to={AppRoutes.MILKING}
				big
				icon="icon-[ph--drop-fill]"
				className="min-h-[64px] w-full text-xl"
			>
				{t('today.milking')}
			</ButtonLink>
			<MilkingDrafts />
			<div className="mt-3 grid grid-cols-2 gap-3">
				<ButtonLink to={AppRoutes.SICK} look="outline" big icon="icon-[ph--first-aid-bold]">
					<span className="text-left leading-tight">{t('today.sick')}</span>
				</ButtonLink>
				<ButtonLink to={AppRoutes.HEALTH_ROUND} look="outline" big icon="icon-[ph--syringe-bold]">
					<span className="text-left leading-tight">{t('today.vaccinate')}</span>
				</ButtonLink>
			</div>
		</>
	)

	const lists = (
		<>
			<Section title={t('today.attention')}>
				{summary.attention.length === 0 ? (
					<p className="flex items-center gap-2.5 py-3 font-bold text-ok">
						<Icon icon="icon-[ph--check-circle-bold]" />
						{t('today.allWell')}
					</p>
				) : (
					<div className="rows">
						{summary.attention.map((item) => (
							<Attention key={item.animalUuid} item={item} />
						))}
					</div>
				)}
			</Section>

			<Section
				title={t('today.tasks')}
				action={
					<Link
						to={AppRoutes.ADD_TASK}
						className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-bold hover:bg-panel"
					>
						<Icon icon="icon-[ph--plus-bold]" className="size-5" />
						{t('tasks.new')}
					</Link>
				}
			>
				{summary.tasks.length === 0 ? (
					<p className="py-3 text-muted">{t('today.noTasks')}</p>
				) : (
					<TaskList tasks={summary.tasks} />
				)}
			</Section>

			{summary.events.length > 0 && (
				<Section title={t('today.events')}>
					<div className="rows">
						{summary.events.map((event) => (
							<EventRow key={event.uuid} event={event} />
						))}
					</div>
				</Section>
			)}
		</>
	)

	if (!desktop) {
		return (
			<>
				{actions}
				<Milk milk={summary.milk} />
				{lists}
			</>
		)
	}
	return <Desktop milk={summary.milk} actions={actions} lists={lists} />
}

export default function TodayPage() {
	const { t } = useTranslation()
	const date = today()
	const farmName = useFarm().data?.farm.name

	return (
		<Page
			title={farmName ?? t('app.name')}
			subtitle={capitalize(
				new Date().toLocaleDateString(t('dates.locale'), {
					weekday: 'long',
					day: 'numeric',
					month: 'long',
				})
			)}
			wide
		>
			<Loaded query={useToday(date)}>{(summary) => <Content summary={summary} />}</Loaded>
		</Page>
	)
}
