import dayjs from 'dayjs'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AppRoutes } from '@/config/routes'

import { useDailyMilk, useFarm } from '@/api/hooks'

import { MonthPicker } from '@/components/MonthPicker'
import { Page } from '@/components/Page'
import { ButtonLink, Empty, Loaded } from '@/components/ui'

import { capitalize, dayInMonth, formatNumber } from '@/lib/format'

export default function MilkPage() {
	const { t } = useTranslation()
	const [month, setMonth] = useState(() => dayjs().format('YYYY-MM'))
	const unit = useFarm().data?.farm.liquidUnit ?? 'L'
	const query = useDailyMilk(`${month}-01`, dayjs(month).endOf('month').format('YYYY-MM-DD'))

	return (
		<Page title={t('milk.title')} back={AppRoutes.TODAY}>
			<MonthPicker month={month} onChange={setMonth} noFuture />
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
						<>
							<p className="mt-4 text-lg">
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
							<table className="mt-5 w-full">
								<thead className="sr-only">
									<tr>
										<th>{t('milk.day')}</th>
										<th>{t('milk.amount')}</th>
									</tr>
								</thead>
								<tbody>
									{[...days].reverse().map((day) => (
										<tr key={day.date} className="border-b border-line">
											<th scope="row" className="w-[38%] py-2.5 pr-3 text-left align-middle">
												<span className="block leading-tight font-bold">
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
													<div className="h-5 flex-1">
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
						</>
					)
				}}
			</Loaded>
		</Page>
	)
}
