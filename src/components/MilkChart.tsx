import clsx from 'clsx'
import dayjs from 'dayjs'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { capitalize, formatNumber, friendlyDate, today } from '@/lib/format'

export interface MilkDay {
	date: string
	total: number
	/** The part that cannot be sold. */
	withheld?: number
	cows?: number
}

/** Every day from the first to the last, with a blank where nobody wrote anything down. */
export const everyDay = (from: string, to: string, days: MilkDay[]): MilkDay[] =>
	Array.from({ length: dayjs(to).diff(from, 'day') + 1 }, (_, i) => {
		const date = dayjs(from).add(i, 'day').format('YYYY-MM-DD')
		return days.find((day) => day.date === date) ?? { date, total: 0 }
	})

/** Per day milked. Today counts only when there is nothing else: it may be half done. */
export const averageOf = (days: MilkDay[]): number | undefined => {
	const milked = days.filter(({ total }) => total > 0)
	const whole = milked.filter(({ date }) => date !== today())
	const counted = whole.length > 0 ? whole : milked
	if (counted.length < 2) return undefined
	return counted.reduce((sum, { total }) => sum + total, 0) / counted.length
}

/** The black board milk is drawn on: yellow can only be read over black. */
export const Board = ({ children, className }: { children: ReactNode; className?: string }) => (
	<div className={clsx('on-bar rounded-2xl bg-bar p-6 text-on-bar', className)}>{children}</div>
)

/** Room over the columns for a number. */
const HEAD = '1.9rem'

/** Milk day by day. What it says is also in the list or table that goes with it. */
export const MilkChart = ({
	days,
	unit,
	average,
}: {
	days: MilkDay[]
	unit: string
	average?: number
}) => {
	const { t } = useTranslation()
	const [pointed, setPointed] = useState<number | null>(null)
	const most = Math.max(...days.map(({ total }) => total), 1)
	const best = days.findIndex(({ total }) => total === most)
	const last = days.reduce((found, { total }, i) => (total > 0 ? i : found), -1)
	const heightOf = (total: number) => `calc((100% - ${HEAD}) * ${total / most})`
	const amount = (total: number) => `${formatNumber(total)} ${unit}`
	/** A whole month: no room for every number. */
	const crowded = days.length > 14
	const anyWithheld = days.some(({ withheld }) => withheld)

	const day = pointed === null ? undefined : days[pointed]
	const side = pointed === null ? 0 : (pointed + 0.5) / days.length

	return (
		// It measures itself: the same chart goes in a wide board and in a narrow one.
		<div className="@container">
			<div className={clsx('flex', average && 'gap-3')}>
				<div
					// biome-ignore lint/a11y/noNoninteractiveTabindex: the arrows go from day to day
					tabIndex={0}
					role="group"
					aria-label={t('milk.chart')}
					className="relative h-52 min-w-0 flex-1 rounded-lg"
					onPointerLeave={() => setPointed(null)}
					onBlur={() => setPointed(null)}
					onKeyDown={({ key }) => {
						const step = { ArrowLeft: -1, ArrowRight: 1 }[key]
						if (!step) return
						const from = pointed ?? (step > 0 ? -1 : days.length)
						setPointed(Math.min(days.length - 1, Math.max(0, from + step)))
					}}
				>
					<div className="absolute inset-0 flex items-end border-b border-on-bar-muted/60">
						{days.map(({ date, total, withheld = 0 }, i) => (
							<div
								key={date}
								className="relative flex h-full flex-1 flex-col items-center justify-end"
								onPointerEnter={() => setPointed(i)}
								onPointerDown={() => setPointed(i)}
							>
								{pointed === null && total > 0 && (i === best || (i === last && !crowded)) && (
									<span
										className={clsx(
											'big-number absolute mb-1.5 text-xl whitespace-nowrap',
											i !== best && 'hidden @md:block'
										)}
										style={{ bottom: heightOf(total) }}
									>
										{formatNumber(total)}
									</span>
								)}
								{total > 0 && (
									<div
										className={clsx(
											'flex w-[62%] max-w-6 flex-col gap-0.5 overflow-hidden rounded-t',
											pointed !== null && pointed !== i && 'opacity-55'
										)}
										style={{ height: heightOf(total) }}
									>
										{withheld > 0 && (
											<div className="bg-[#7d858c]" style={{ flexGrow: withheld }} />
										)}
										{total > withheld && (
											<div className="bg-tag" style={{ flexGrow: total - withheld }} />
										)}
									</div>
								)}
							</div>
						))}
					</div>
					{average !== undefined && (
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-on-bar"
							style={{ bottom: heightOf(average) }}
						/>
					)}
					{day && (
						<div
							role="status"
							className="pointer-events-none absolute bottom-[calc(100%-1.6rem)] z-10 rounded-lg bg-on-bar px-3 py-2 text-sm leading-tight whitespace-nowrap text-tag-ink"
							style={{ left: `${side * 100}%`, translate: `${-side * 100}%` }}
						>
							<strong className="big-number block text-2xl">
								{day.total > 0 ? amount(day.total) : t('milk.nothing')}
							</strong>
							{capitalize(friendlyDate(day.date))}
							{!!day.cows && ` · ${t('milk.cows', { count: day.cows })}`}
							{!!day.withheld && (
								<span className="block">
									{t('milk.notForSale', { amount: amount(day.withheld) })}
								</span>
							)}
						</div>
					)}
				</div>
				{average !== undefined && (
					<div aria-hidden="true" className="relative w-20 shrink-0 text-sm leading-tight">
						<p className="absolute translate-y-1/2" style={{ bottom: heightOf(average) }}>
							{t('milk.averageShort')}
							<strong className="block whitespace-nowrap">{amount(average)}</strong>
						</p>
					</div>
				)}
			</div>
			<div
				aria-hidden="true"
				className={clsx('mt-1.5 flex text-center text-sm', average && 'mr-[5.75rem]')}
			>
				{days.map(({ date }, i) => (
					<span
						key={date}
						className={clsx(
							'min-w-0 flex-1',
							date === today() ? 'font-bold text-tag' : 'text-on-bar-muted'
						)}
					>
						{!crowded && <span className="hidden @md:block">{dayjs(date).format('dd')}</span>}
						<span
							className={clsx(
								(days.length - i) % 2 === 0 && (crowded ? 'hidden' : 'hidden @md:inline'),
								crowded && (days.length - i) % 4 === 3 && 'hidden @md:inline'
							)}
						>
							{dayjs(date).date()}
						</span>
					</span>
				))}
			</div>
			{anyWithheld && (
				<ul className="mt-3 flex gap-5 text-sm">
					<li className="flex items-center gap-2">
						<span className="size-3 rounded-sm bg-tag" />
						{t('milk.forSale')}
					</li>
					<li className="flex items-center gap-2">
						<span className="size-3 rounded-sm bg-[#7d858c]" />
						{t('milk.withheldShort')}
					</li>
				</ul>
			)}
		</div>
	)
}
