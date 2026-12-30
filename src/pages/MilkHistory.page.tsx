import clsx from 'clsx'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { generatePath, useParams, useSearchParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useAnimal, useFarm, useMilkRecords } from '@/api/hooks'

import { LoadedPage, Page } from '@/components/Page'
import { Icon, Loaded, Row } from '@/components/ui'

import { capitalize, dayInMonth, formatNumber } from '@/lib/format'
import { groupBy } from '@/lib/history'
import type { AnimalDetails, MilkRecord } from '@/types'

/** One line per month, and only one of them open: years of milkings still fit in a few screens. */
const Months = ({ records, partial }: { records: MilkRecord[]; partial: boolean }) => {
	const { t } = useTranslation()
	const unit = useFarm().data?.farm.liquidUnit ?? 'L'
	const [params, setParams] = useSearchParams()
	const months = groupBy(records, ({ date }) => date.slice(0, 7)).sort(([a], [b]) =>
		b.localeCompare(a)
	)
	// In the address, so that it is still open after correcting a milking.
	const open = params.get('month') ?? months[0]?.[0]

	if (records.length === 0) return <p className="py-3 text-muted">{t('animal.noMilk')}</p>
	return (
		<>
			{partial && <p className="mb-3 font-bold">{t('history.latestMilk')}</p>}
			<div className="rows">
				{months.map(([month, milkings]) => {
					const isOpen = month === open
					// Without the older ones, the first month may be cut in half.
					const isWhole = !partial || month !== months.at(-1)?.[0]
					return (
						<section key={month}>
							<h2>
								<button
									type="button"
									aria-expanded={isOpen}
									className="flex min-h-[74px] w-full items-center gap-3.5 text-left hover:bg-panel"
									onClick={() => setParams({ month: isOpen ? '' : month }, { replace: true })}
								>
									<span className="flex-1 text-lg font-extrabold">
										{capitalize(dayjs(month).format('MMMM YYYY'))}
									</span>
									{isWhole && (
										<span className="big-number text-3xl whitespace-nowrap">
											{formatNumber(
												milkings.reduce((sum, { quantity }) => sum + quantity, 0),
												0
											)}{' '}
											{unit}
										</span>
									)}
									<Icon
										icon="icon-[ph--caret-down-bold]"
										className={clsx('size-5', isOpen && 'rotate-180')}
									/>
								</button>
							</h2>
							{isOpen && (
								<div className="rows border-t border-line pb-4 pl-3">
									{milkings.map((record) => (
										<Row
											key={record.uuid}
											to={generatePath(AppRoutes.EDIT_MILK_RECORD, {
												animalUuid: record.animalUuid,
												recordUuid: record.uuid,
											})}
											title={capitalize(dayInMonth(record.date))}
											detail={record.session && t(`session.${record.session}`)}
											trail={
												<span className="big-number text-2xl whitespace-nowrap">
													{formatNumber(record.quantity)} {unit}
												</span>
											}
										/>
									))}
								</div>
							)}
						</section>
					)
				})}
			</div>
		</>
	)
}

const History = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const all = useMilkRecords(animal.uuid, true)
	// With no signal, the latest ones came with the animal.
	const stuck = !all.data && (all.error || all.fetchStatus === 'paused')
	return (
		<Page
			title={t('history.milk', { number: animal.animalId })}
			back={generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })}
		>
			{stuck && animal.productionRecords.length > 0 ? (
				<Months records={animal.productionRecords} partial />
			) : (
				<Loaded query={all}>{(records) => <Months records={records} partial={false} />}</Loaded>
			)}
		</Page>
	)
}

/** Every milking of a cow, by month. */
export default function MilkHistoryPage() {
	const { t } = useTranslation()
	const { animalUuid } = useParams()
	return (
		<LoadedPage title={t('animal.milk')} back={AppRoutes.ANIMALS} query={useAnimal(animalUuid)}>
			{(animal) => <History animal={animal} />}
		</LoadedPage>
	)
}
