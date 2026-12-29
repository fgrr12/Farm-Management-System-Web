import dayjs from 'dayjs'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AppRoutes } from '@/config/routes'

import { useDailyMilk, useFarm } from '@/api/hooks'

import { averageOf, Board, everyDay, MilkChart } from '@/components/MilkChart'
import { MonthPicker } from '@/components/MonthPicker'
import { Page } from '@/components/Page'
import { ButtonLink, Empty, Loaded } from '@/components/ui'

import { capitalize, dayInMonth, formatNumber, today } from '@/lib/format'
import { useDesktop } from '@/lib/useDesktop'
import type { DailyMilk } from '@/types'

const lastDay = (month: string) => dayjs(month).endOf('month').format('YYYY-MM-DD')

/** The month drawn day by day, and how it went against the one before. */
const MonthBoard = ({ month, days, unit }: { month: string; days: DailyMilk[]; unit: string }) => {
	const { t } = useTranslation()
	const before = dayjs(month).subtract(1, 'month').format('YYYY-MM')
	const averageBefore = averageOf(useDailyMilk(`${before}-01`, lastDay(before)).data ?? [])
	const end = [today(), lastDay(month)].sort()[0]!
	const total = days.reduce((sum, day) => sum + day.total, 0)

	return (
		<Board>
			<h2 className="text-lg font-bold">{t('milk.monthTotal')}</h2>
			<p className="big-number my-1 text-6xl">
				{formatNumber(total, 0)} {unit}
			</p>
			<p className="mb-6 min-h-6 text-on-bar-muted">
				{averageBefore &&
					t('milk.monthBefore', { amount: `${formatNumber(averageBefore)} ${unit}` })}
			</p>
			<MilkChart days={everyDay(`${month}-01`, end, days)} unit={unit} average={averageOf(days)} />
		</Board>
	)
}

export default function MilkPage() {
	const { t } = useTranslation()
	const [month, setMonth] = useState(() => dayjs().format('YYYY-MM'))
	const unit = useFarm().data?.farm.liquidUnit ?? 'L'
	const query = useDailyMilk(`${month}-01`, lastDay(month))
	const desktop = useDesktop()

	return (
		<Page title={t('milk.title')} back={AppRoutes.TODAY} wide>
			<div className="mx-auto max-w-2xl lg:mx-0 lg:max-w-md lg:pt-3">
				<MonthPicker month={month} onChange={setMonth} noFuture />
			</div>
			<Loaded query={query}>
				{(days) => {
					if (days.length === 0) {
						return (
							<Empty icon="icon-[ph--drop-bold]" title={t('milk.empty')}>
								<ButtonLink to={AppRoutes.MILKING}>{t('today.milking')}</ButtonLink>
							</Empty>
						)
					}
					const total = days.reduce((sum, day) => sum + day.total, 0)
					const withheld = days.reduce((sum, day) => sum + day.withheld, 0)
					const most = Math.max(...days.map((day) => day.total))
					return (
						<div className="mx-auto max-w-2xl lg:mt-6 lg:grid lg:max-w-none lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-x-10">
							{desktop && (
								<div className="sticky top-6">
									<MonthBoard month={month} days={days} unit={unit} />
								</div>
							)}
							<div>
								<p className="mt-4 text-lg lg:hidden">
									{t('milk.total')}{' '}
									<strong className="big-number text-4xl">
										{formatNumber(total, 0)} {unit}
									</strong>
									<span className="block text-muted">
										{t('milk.average', { amount: `${formatNumber(total / days.length)} ${unit}` })}
									</span>
									{withheld > 0 && (
										<span className="mt-1 block font-bold text-bad">
											{t('milk.withheld', { amount: `${formatNumber(withheld)} ${unit}` })}
										</span>
									)}
								</p>
								<table className="mt-5 w-full lg:mt-0">
									<thead className="sr-only">
										<tr>
											<th>{t('milk.day')}</th>
											<th>{t('milk.amount')}</th>
										</tr>
									</thead>
									<tbody>
										{[...days].reverse().map((day) => (
											<tr key={day.date} className="border-b border-line">
												<th
													scope="row"
													className="w-[38%] py-2.5 pr-3 text-left align-middle lg:w-auto lg:whitespace-nowrap"
												>
													<span className="block leading-tight font-bold lg:mr-2 lg:inline">
														{capitalize(dayInMonth(day.date))}
													</span>
													<span className="text-[0.94rem] font-medium text-muted">
														{t('milk.cows', { count: day.cows })}
													</span>
													{day.withheld > 0 && (
														<span className="block text-[0.94rem] leading-tight font-bold text-bad">
															{t('milk.notForSale', {
																amount: `${formatNumber(day.withheld)} ${unit}`,
															})}
														</span>
													)}
												</th>
												<td>
													<div className="flex items-center gap-3">
														<div className="h-5 flex-1 lg:invisible">
															<div
																className="h-full rounded-sm bg-tag"
																style={{ width: `${(day.total / most) * 100}%` }}
															/>
														</div>
														<span className="big-number w-24 text-right text-2xl whitespace-nowrap">
															{formatNumber(day.total)} {unit}
														</span>
													</div>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</div>
					)
				}}
			</Loaded>
		</Page>
	)
}
