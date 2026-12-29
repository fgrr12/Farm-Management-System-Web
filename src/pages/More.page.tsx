import { useTranslation } from 'react-i18next'

import { AppRoutes } from '@/config/routes'

import { useIsOwner, useSession } from '@/store/useSession'

import { Page } from '@/components/Page'
import { Icon, Row } from '@/components/ui'

import { useInstall } from '@/lib/install'

export default function MorePage() {
	const { t } = useTranslation()
	const isOwner = useIsOwner()
	const user = useSession((state) => state.user)
	const { install, byHand } = useInstall()

	const items = [
		{ to: AppRoutes.MILK, icon: 'icon-[ph--drop-bold]', key: 'milk' },
		isOwner && { to: AppRoutes.EMPLOYEES, icon: 'icon-[ph--users-bold]', key: 'employees' },
		{ to: AppRoutes.SPECIES, icon: 'icon-[ph--dna-bold]', key: 'species' },
		isOwner && { to: AppRoutes.FARM, icon: 'icon-[ph--barn-bold]', key: 'farm' },
		isOwner && {
			to: AppRoutes.TAX_DETAILS,
			icon: 'icon-[ph--identification-card-bold]',
			key: 'taxDetails',
		},
		user?.role === 'admin' && { to: AppRoutes.FARMS, icon: 'icon-[ph--farm-bold]', key: 'farms' },
		{ to: AppRoutes.ACCOUNT, icon: 'icon-[ph--user-circle-bold]', key: 'account' },
	].filter((item) => !!item) as {
		to: string
		icon: string
		key: 'milk' | 'employees' | 'species' | 'farm' | 'taxDetails' | 'farms' | 'account'
	}[]

	return (
		<Page title={t('nav.more')}>
			<div className="rows">
				{items.map(({ to, icon, key }) => (
					<Row
						key={to}
						to={to}
						lead={<Icon icon={icon} className="mx-1 size-8" />}
						title={t(`nav.${key}`)}
						detail={t(`more.${key}`)}
					/>
				))}
				{install && (
					<button
						type="button"
						onClick={install}
						className="flex min-h-[74px] w-full items-center gap-3.5 text-left hover:bg-panel"
					>
						<Icon icon="icon-[ph--download-simple-bold]" className="mx-1 size-8" />
						<span className="font-bold">{t('more.install')}</span>
					</button>
				)}
				{byHand && (
					<Row
						lead={<Icon icon="icon-[ph--download-simple-bold]" className="mx-1 size-8" />}
						title={t('more.install')}
						detail={t('more.installIphone')}
					/>
				)}
			</div>
		</Page>
	)
}
