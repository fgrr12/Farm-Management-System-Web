import clsx from 'clsx'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useEvents } from '@/api/hooks'

import { EventRow } from '@/components/EventRow'
import { MonthPicker } from '@/components/MonthPicker'
import { Page } from '@/components/Page'
import { ButtonLink, Loaded, Section } from '@/components/ui'

import { capitalize, eventTitle, friendlyDate, today } from '@/lib/format'
import type { CalendarEvent } from '@/types'

const MonthGrid = ({
	month,
	chosen,
	events,
	onChoose,
}: {
	month: string
	chosen: string | null
	events: CalendarEvent[]
	onChoose: (date: string | null) => void
}) => {
	const { t } = useTranslation()
	const first = dayjs(`${month}-01`)
	const blanks = (first.day() + 6) % 7
	const days = Array.from({ length: first.daysInMonth() }, (_, i) =>
		first.add(i, 'day').format('YYYY-MM-DD')
	)

	return (
		<div className="mt-4 grid grid-cols-7 gap-1 text-center xl:gap-1.5">
			{Array.from({ length: 7 }, (_, i) => (
				<span key={i} aria-hidden="true" className="pb-1 text-[0.94rem] font-bold text-muted">
					{dayjs('2024-01-01').add(i, 'day').format('dd')}
				</span>
			))}
			{days.map((date, i) => {
				const things = events.filter((event) => event.date === date)
				const count = things.length
				const isChosen = date === chosen
				return (
					<button
						key={date}
						type="button"
						style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}
						aria-pressed={isChosen}
						aria-label={`${friendlyDate(date)}${count ? `, ${t('calendar.things', { count })}` : ''}`}
						onClick={() => onChoose(isChosen ? null : date)}
						className={clsx(
							'flex min-h-[52px] flex-col items-center justify-center rounded-lg text-lg font-bold hover:bg-panel aria-pressed:bg-primary aria-pressed:text-on-primary xl:min-h-28 xl:min-w-0 xl:items-stretch xl:justify-start xl:border xl:border-line xl:p-2 xl:text-left',
							date === today() && 'ring-[2.5px] ring-edge ring-inset'
						)}
					>
						{i + 1}
						<span
							className={clsx(
								'mt-0.5 h-1.5 w-5 rounded-full xl:hidden',
								count > 0 && (isChosen ? 'bg-on-primary' : 'bg-tag ring-1 ring-edge')
							)}
						/>
						{/* With room, what there is that day instead of a mark. */}
						{things.slice(0, 2).map((event) => (
							<span
								key={event.uuid}
								className={clsx(
									'mt-1 hidden rounded bg-panel px-1.5 py-1 text-sm leading-tight font-medium text-ink xl:line-clamp-2',
									event.status === 'completed' && 'line-through'
								)}
							>
								{eventTitle(event)}
							</span>
						))}
						{count > 2 && (
							<span className="mt-1 hidden text-sm leading-tight xl:block">
								{t('calendar.moreThings', { count: count - 2 })}
							</span>
						)}
					</button>
				)
			})}
		</div>
	)
}

export default function CalendarPage() {
	const { t } = useTranslation()
	const [params, setParams] = useSearchParams()
	const chosen = params.get('day')
	const month = chosen?.slice(0, 7) ?? params.get('month') ?? dayjs().format('YYYY-MM')
	const query = useEvents(`${month}-01`, dayjs(month).endOf('month').format('YYYY-MM-DD'))

	return (
		<Page title={t('calendar.title')} wide>
			<div className="lg:grid lg:grid-cols-2 lg:gap-x-10 xl:grid-cols-[2fr_1fr] lg:pt-3">
				<div>
					<MonthPicker
						month={month}
						onChange={(next) => setParams({ month: next }, { replace: true })}
					/>
					<MonthGrid
						month={month}
						chosen={chosen}
						events={(query.data ?? []).filter(({ status }) => status !== 'cancelled')}
						onChoose={(day) => setParams(day ? { day } : { month }, { replace: true })}
					/>
					<ButtonLink
						to={`${AppRoutes.ADD_EVENT}${chosen ? `?date=${chosen}` : ''}`}
						icon="icon-[ph--plus-bold]"
						className="mt-4 w-full lg:w-auto"
					>
						{t('calendar.add')}
					</ButtonLink>
				</div>
				<Section
					className="lg:mt-0"
					title={chosen ? capitalize(friendlyDate(chosen)) : t('calendar.thisMonth')}
				>
					<Loaded query={query}>
						{(events) => {
							const shown = events
								.filter(
									(event) => event.status !== 'cancelled' && (!chosen || event.date === chosen)
								)
								.sort((a, b) =>
									`${a.date}${a.time ?? ''}`.localeCompare(`${b.date}${b.time ?? ''}`)
								)
							return shown.length === 0 ? (
								<p className="py-3 text-muted">
									{chosen ? t('calendar.emptyDay') : t('calendar.emptyMonth')}
								</p>
							) : (
								<div className="rows">
									{shown.map((event) => (
										<EventRow key={event.uuid} event={event} hideDate={!!chosen} />
									))}
								</div>
							)
						}}
					</Loaded>
				</Section>
			</div>
		</Page>
	)
}
