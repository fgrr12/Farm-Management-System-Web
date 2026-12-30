import { onlineManager, useMutationState } from '@tanstack/react-query'
import clsx from 'clsx'
import { lazy, Suspense, useEffect, useLayoutEffect, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useIsOwner, useSession } from '@/store/useSession'
import { useUi } from '@/store/useUi'

import { useFarm, useToday } from '@/api/hooks'
import { watchNotices } from '@/api/notices'

import { today } from '@/lib/format'
import { useDesktop } from '@/lib/useDesktop'
import { Unsent } from './Unsent'
import { Icon } from './ui'

const VoiceDialog = lazy(() => import('./VoiceDialog'))

const OfflineBar = () => {
	const { t } = useTranslation()
	const online = useSyncExternalStore(
		(listener) => onlineManager.subscribe(listener),
		() => onlineManager.isOnline()
	)
	const waiting = useMutationState({
		filters: { predicate: ({ state }) => state.isPaused },
	}).length

	if (online) return null
	return (
		<p
			role="status"
			className="no-print flex items-center justify-center gap-2.5 bg-bar px-4 py-2.5 text-center font-bold text-on-bar"
		>
			<Icon icon="icon-[ph--wifi-slash-bold]" className="size-5" />
			{waiting ? t('offline.waiting', { count: waiting }) : t('offline.bar')}
		</p>
	)
}

/** What is waiting behind an item of the side menu. */
const Pending = ({ of }: { of: 'attention' | 'tasks' }) => {
	const { t } = useTranslation()
	const summary = useToday(today()).data
	const count = summary?.[of].filter((item) => !('status' in item) || item.status !== 'done').length
	if (!count) return null
	return (
		<span className="big-number ml-auto text-2xl">
			{count}
			<span className="sr-only"> {t(`nav.pending.${of}`)}</span>
		</span>
	)
}

/** One bar for both sizes: five items along the bottom of a phone, all of them down the side of a computer. */
const Navigation = () => {
	const { t } = useTranslation()
	const isOwner = useIsOwner()
	const isAdmin = useSession(({ user }) => user?.role === 'admin')
	const farmName = useFarm().data?.farm.name
	const desktop = useDesktop()

	const items = [
		{
			to: AppRoutes.TODAY,
			label: t('nav.today'),
			icon: 'icon-[ph--house-bold]',
			on: 'icon-[ph--house-fill]',
		},
		{
			to: AppRoutes.ANIMALS,
			label: t('nav.animals'),
			icon: 'icon-[ph--cow-bold]',
			on: 'icon-[ph--cow-fill]',
			pending: 'attention' as const,
		},
		{
			to: AppRoutes.TASKS,
			label: t('nav.tasks'),
			icon: 'icon-[ph--check-square-bold]',
			on: 'icon-[ph--check-square-fill]',
			pending: 'tasks' as const,
		},
		{
			to: AppRoutes.CALENDAR,
			label: t('nav.calendar'),
			icon: 'icon-[ph--calendar-blank-bold]',
			on: 'icon-[ph--calendar-blank-fill]',
		},
		{
			to: AppRoutes.MORE,
			label: t('nav.more'),
			icon: 'icon-[ph--list-bold]',
			on: 'icon-[ph--list-bold]',
			only: 'phone',
		},
		{
			to: AppRoutes.MILK,
			label: t('nav.milk'),
			icon: 'icon-[ph--drop-bold]',
			on: 'icon-[ph--drop-fill]',
			only: 'desk',
			endsGroup: true,
		},
		{
			to: AppRoutes.EMPLOYEES,
			label: t('nav.employees'),
			icon: 'icon-[ph--users-bold]',
			on: 'icon-[ph--users-fill]',
			only: 'desk',
			hidden: !isOwner,
		},
		{
			to: AppRoutes.SPECIES,
			label: t('nav.species'),
			icon: 'icon-[ph--dna-bold]',
			on: 'icon-[ph--dna-fill]',
			only: 'desk',
		},
		{
			to: AppRoutes.FARM,
			label: t('nav.farm'),
			icon: 'icon-[ph--barn-bold]',
			on: 'icon-[ph--barn-fill]',
			only: 'desk',
			hidden: !isOwner,
		},
		{
			to: AppRoutes.TAX_DETAILS,
			label: t('nav.taxDetails'),
			icon: 'icon-[ph--identification-card-bold]',
			on: 'icon-[ph--identification-card-fill]',
			only: 'desk',
			hidden: !isOwner,
		},
		{
			to: AppRoutes.FARMS,
			label: t('nav.farms'),
			icon: 'icon-[ph--farm-bold]',
			on: 'icon-[ph--farm-fill]',
			only: 'desk',
			hidden: !isAdmin,
		},
		{
			to: AppRoutes.ACCOUNT,
			label: t('nav.account'),
			icon: 'icon-[ph--user-circle-bold]',
			on: 'icon-[ph--user-circle-fill]',
			only: 'desk',
		},
	].filter(({ hidden }) => !hidden)

	return (
		<nav
			aria-label={t('nav.label')}
			className="on-bar no-print fixed inset-x-0 bottom-0 z-10 bg-bar pb-[env(safe-area-inset-bottom)] text-on-bar-muted lg:inset-y-0 lg:right-auto lg:w-64 lg:overflow-y-auto lg:px-3 lg:py-6"
		>
			<p className="mb-5 hidden px-3 text-xl leading-tight font-extrabold text-tag lg:block">
				{farmName ?? t('app.name')}
			</p>
			<ul className="mx-auto flex max-w-2xl lg:block lg:space-y-1">
				{items.map(({ to, label, icon, on, only, pending, endsGroup }) => (
					<li
						key={to}
						className={clsx(
							'flex-1',
							only === 'phone' && 'lg:hidden',
							only === 'desk' && 'hidden lg:block',
							endsGroup && 'lg:mb-4 lg:border-b lg:border-on-bar-muted/30 lg:pb-4'
						)}
					>
						<NavLink
							to={to}
							end={to === AppRoutes.TODAY}
							className={({ isActive }) =>
								clsx(
									'flex min-h-[66px] flex-col items-center justify-center gap-1 text-[0.82rem] font-bold lg:min-h-[52px] lg:flex-row lg:justify-start lg:gap-3.5 lg:rounded-control lg:px-3 lg:text-base',
									isActive ? 'text-tag lg:bg-tag lg:text-tag-ink' : 'hover:text-on-bar'
								)
							}
						>
							{({ isActive }) => (
								<>
									<Icon icon={isActive ? on : icon} className="size-7 lg:size-6" />
									{label}
									{desktop && pending && <Pending of={pending} />}
								</>
							)}
						</NavLink>
					</li>
				))}
			</ul>
		</nav>
	)
}

/** How far down each screen of the history was. */
const leftAt = new Map<string, number>()
window.history.scrollRestoration = 'manual'

export const Shell = () => {
	const { t } = useTranslation()
	const { pathname, key } = useLocation()
	const cameBack = useNavigationType()
	const farmUuid = useSession((state) => state.farmUuid)
	const voiceOpen = useUi((state) => state.voiceOpen)

	useEffect(() => {
		if (farmUuid) return watchNotices(farmUuid)
	}, [farmUuid])

	// biome-ignore lint/correctness/useExhaustiveDependencies: only when the screen changes
	useLayoutEffect(() => {
		// A new screen starts at the top; going back finds it where it was left.
		window.scrollTo(0, cameBack === 'POP' ? (leftAt.get(key) ?? 0) : 0)
	}, [pathname])

	// Before painting too, or the jump to the top would be written down for the screen just left.
	useLayoutEffect(() => {
		const remember = () => leftAt.set(key, window.scrollY)
		remember()
		window.addEventListener('scroll', remember, { passive: true })
		return () => window.removeEventListener('scroll', remember)
	}, [key])

	return (
		<div className="min-h-dvh lg:pl-64">
			<a
				href="#content"
				className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-bar focus:p-4 focus:font-bold focus:text-on-bar"
			>
				{t('nav.skip')}
			</a>
			<OfflineBar />
			<Unsent />
			<Suspense>
				<Outlet />
			</Suspense>
			<Navigation />
			{voiceOpen && (
				<Suspense>
					<VoiceDialog />
				</Suspense>
			)}
		</div>
	)
}
