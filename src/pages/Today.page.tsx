import { useTranslation } from 'react-i18next'
import { generatePath, Link } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useAnimals, useFarm, useToday } from '@/api/hooks'

import { EarTag } from '@/components/EarTag'
import { EventRow } from '@/components/EventRow'
import { MilkingDrafts } from '@/components/MilkingDrafts'
import { Page } from '@/components/Page'
import { TaskList } from '@/components/TaskList'
import { ButtonLink, Empty, Icon, Loaded, Row, Section } from '@/components/ui'

import { capitalize, formatNumber, friendlyDate, today } from '@/lib/format'
import type { AttentionItem, TodaySummary } from '@/types'

const Attention = ({ item }: { item: AttentionItem }) => {
	const { t } = useTranslation()
	const { healthStatus, withdrawalEndDate, since } = item
	const gender = useAnimals().data?.find(({ uuid }) => uuid === item.animalUuid)?.gender
	const status = t(`status.${healthStatus}`, { context: gender === 'Male' ? 'male' : undefined })
	const isSick = !['healthy', 'withdrawal', 'unknown'].includes(healthStatus)
	const until = withdrawalEndDate ? friendlyDate(withdrawalEndDate) : null

	if (!isSick) {
		return (
			<Row
				to={generatePath(AppRoutes.ANIMAL, { animalUuid: item.animalUuid })}
				lead={<EarTag number={item.animalId} />}
				title={t('today.noMilkSale')}
				detail={until && t('today.until', { date: until })}
			/>
		)
	}

	return (
		<Row
			to={generatePath(AppRoutes.ANIMAL, { animalUuid: item.animalUuid })}
			lead={<EarTag number={item.animalId} />}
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

const Milk = ({ milk }: { milk: TodaySummary['milk'] }) => {
	const { t } = useTranslation()
	const unit = useFarm().data?.farm.liquidUnit ?? 'L'
	if (milk.today.cows === 0 && milk.yesterday.cows === 0) return null

	const started = milk.today.cows > 0
	const { total, withheld } = started ? milk.today : milk.yesterday
	const missing = milk.yesterday.cows - milk.today.cows

	return (
		<Link
			to={AppRoutes.MILK}
			className="mt-3.5 flex items-center justify-between gap-4 rounded-control bg-panel px-4 py-3 hover:bg-line"
		>
			<span>
				<span className="block text-lg font-bold">
					{started ? t('today.milk') : t('today.milkYesterday')}
				</span>
				<span className="block text-muted">
					{started
						? missing > 0
							? t('today.cowsMissing', { count: missing })
							: t('today.cowsDone', { count: milk.today.cows })
						: t('today.notMilkedYet')}
				</span>
				{withheld > 0 && (
					<span className="block font-bold text-bad">
						{t('milk.notForSale', { amount: `${formatNumber(withheld)} ${unit}` })}
					</span>
				)}
			</span>
			<span className="big-number text-5xl whitespace-nowrap">
				{formatNumber(total)} {unit}
			</span>
		</Link>
	)
}

const Content = ({ summary }: { summary: TodaySummary }) => {
	const { t } = useTranslation()

	if (summary.animalCount === 0) {
		return (
			<Empty icon="icon-[ph--cow-bold]" title={t('today.start')}>
				<ButtonLink to={AppRoutes.ADD_ANIMAL} big icon="icon-[ph--plus-bold]">
					{t('animals.add')}
				</ButtonLink>
			</Empty>
		)
	}

	return (
		<div className="lg:grid lg:grid-cols-2 lg:gap-x-12">
			<div>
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
				<Milk milk={summary.milk} />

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
			</div>

			<div>
				<Section
					title={t('today.tasks')}
					className="lg:mt-0"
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
			</div>
		</div>
	)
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
