import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'

import { capitalize } from '@/lib/format'
import { Icon } from './ui'

/** ‹ Diciembre 2026 › — `month` is "YYYY-MM". */
export const MonthPicker = ({
	month,
	onChange,
	noFuture,
}: {
	month: string
	onChange: (month: string) => void
	noFuture?: boolean
}) => {
	const { t } = useTranslation()
	const move = (by: number) => onChange(dayjs(month).add(by, 'month').format('YYYY-MM'))
	const button =
		'grid size-14 place-items-center rounded-control border-[2.5px] border-edge hover:bg-panel disabled:border-line disabled:text-muted'

	return (
		<div className="flex items-center justify-between gap-3">
			<button
				type="button"
				className={button}
				aria-label={t('calendar.previousMonth')}
				onClick={() => move(-1)}
			>
				<Icon icon="icon-[ph--caret-left-bold]" />
			</button>
			<h2 aria-live="polite" className="text-xl font-extrabold">
				{capitalize(dayjs(month).format('MMMM YYYY'))}
			</h2>
			<button
				type="button"
				className={button}
				aria-label={t('calendar.nextMonth')}
				disabled={noFuture && month >= dayjs().format('YYYY-MM')}
				onClick={() => move(1)}
			>
				<Icon icon="icon-[ph--caret-right-bold]" />
			</button>
		</div>
	)
}
