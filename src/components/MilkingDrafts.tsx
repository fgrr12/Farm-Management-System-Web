import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { useSession } from '@/store/useSession'

import { capitalize, friendlyDate } from '@/lib/format'
import { milkingPath, openDrafts } from '@/lib/milking'
import { Icon } from './ui'

/** Milkings typed on this phone and never saved. `except` is the one already on screen. */
export const MilkingDrafts = ({ except }: { except?: string }) => {
	const { t } = useTranslation()
	const farmUuid = useSession((state) => state.farmUuid)

	return openDrafts(farmUuid)
		.filter(({ key }) => key !== except)
		.map(({ key, date, session, cows }) => (
			<Link
				key={key}
				to={milkingPath(date, session)}
				className="mt-3 flex min-h-[58px] items-center gap-3 rounded-control border-[2.5px] border-bad px-4 py-2 hover:bg-panel"
			>
				<Icon icon="icon-[ph--warning-circle-bold]" className="size-7 text-bad" />
				<span className="flex-1 leading-tight">
					<span className="block font-bold text-bad">{t('milking.unsaved')}</span>
					{capitalize(friendlyDate(date))} {t(`milking.in.${session}`)} ·{' '}
					{t('milking.cows', { count: cows })}
				</span>
				<Icon icon="icon-[ph--caret-right-bold]" className="size-5" />
			</Link>
		))
}
