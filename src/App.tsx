import { type ComponentType, lazy, type ReactNode, Suspense, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useIsOwner, useSession } from '@/store/useSession'

import { removeOldPushWorker } from '@/api/notices'

import { EarTag } from '@/components/EarTag'
import { Messages } from '@/components/Messages'
import { Page } from '@/components/Page'
import { Shell } from '@/components/Shell'
import { ButtonLink, Empty } from '@/components/ui'

import TodayPage from '@/pages/Today.page'

const page = (load: () => Promise<{ default: ComponentType }>) => ({ load, Page: lazy(load) })

/** Everything a signed-in person can open. `owner` screens are for owners and admins. */
const SCREENS: {
	path: string
	owner?: boolean
	load: () => Promise<{ default: ComponentType }>
	Page: ComponentType
}[] = [
	{ path: AppRoutes.MILKING, ...page(() => import('@/pages/Milking.page')) },
	{ path: AppRoutes.MILK, ...page(() => import('@/pages/Milk.page')) },
	{ path: AppRoutes.SICK, ...page(() => import('@/pages/Sick.page')) },
	{ path: AppRoutes.HEALTH_ROUND, ...page(() => import('@/pages/HealthRound.page')) },
	{ path: AppRoutes.NOTIFICATIONS, ...page(() => import('@/pages/Notices.page')) },
	{ path: AppRoutes.MORE, ...page(() => import('@/pages/More.page')) },
	{ path: AppRoutes.ANIMALS, ...page(() => import('@/pages/Animals.page')) },
	{ path: AppRoutes.ANIMAL, ...page(() => import('@/pages/Animal.page')) },
	{ path: AppRoutes.ADD_ANIMAL, ...page(() => import('@/pages/AnimalForm.page')) },
	{ path: AppRoutes.EDIT_ANIMAL, ...page(() => import('@/pages/AnimalForm.page')) },
	{ path: AppRoutes.LEAVE_FARM, ...page(() => import('@/pages/LeaveFarm.page')) },
	{ path: AppRoutes.ADD_HEALTH_RECORD, ...page(() => import('@/pages/HealthForm.page')) },
	{ path: AppRoutes.EDIT_HEALTH_RECORD, ...page(() => import('@/pages/HealthForm.page')) },
	{ path: AppRoutes.EDIT_MILK_RECORD, ...page(() => import('@/pages/MilkRecord.page')) },
	{ path: AppRoutes.HEALTH_HISTORY, ...page(() => import('@/pages/HealthHistory.page')) },
	{ path: AppRoutes.MILK_HISTORY, ...page(() => import('@/pages/MilkHistory.page')) },
	{ path: AppRoutes.CALVES, ...page(() => import('@/pages/Calves.page')) },
	{ path: AppRoutes.FAMILY, ...page(() => import('@/pages/Family.page')) },
	{ path: AppRoutes.TASKS, ...page(() => import('@/pages/Tasks.page')) },
	{ path: AppRoutes.ADD_TASK, ...page(() => import('@/pages/TaskForm.page')) },
	{ path: AppRoutes.EDIT_TASK, ...page(() => import('@/pages/TaskForm.page')) },
	{ path: AppRoutes.CALENDAR, ...page(() => import('@/pages/Calendar.page')) },
	{ path: AppRoutes.ADD_EVENT, ...page(() => import('@/pages/EventForm.page')) },
	{ path: AppRoutes.EDIT_EVENT, ...page(() => import('@/pages/EventForm.page')) },
	{ path: AppRoutes.SPECIES, ...page(() => import('@/pages/Species.page')) },
	{ path: AppRoutes.ACCOUNT, ...page(() => import('@/pages/Account.page')) },
	{ path: AppRoutes.EMPLOYEES, owner: true, ...page(() => import('@/pages/Employees.page')) },
	{ path: AppRoutes.ADD_EMPLOYEE, owner: true, ...page(() => import('@/pages/EmployeeForm.page')) },
	{
		path: AppRoutes.EDIT_EMPLOYEE,
		owner: true,
		...page(() => import('@/pages/EmployeeForm.page')),
	},
	{ path: AppRoutes.FARM, owner: true, ...page(() => import('@/pages/Farm.page')) },
	{ path: AppRoutes.TAX_DETAILS, owner: true, ...page(() => import('@/pages/TaxDetails.page')) },
	{ path: AppRoutes.FARMS, owner: true, ...page(() => import('@/pages/Farms.page')) },
]
const LoginPage = lazy(() => import('@/pages/Login.page'))
const PublicAnimalPage = lazy(() => import('@/pages/PublicAnimal.page'))

const Opening = () => {
	const { t } = useTranslation()
	return (
		<div role="status" className="grid min-h-dvh place-items-center bg-bar">
			<EarTag number="" size={110} className="waiting" />
			<span className="sr-only">{t('actions.loading')}</span>
		</div>
	)
}

const Notice = ({ text }: { text: 'app.notAllowed' | 'app.notFound' }) => {
	const { t } = useTranslation()
	return (
		<Page title={t('app.name')}>
			<Empty icon="icon-[ph--signpost-bold]" title={t(text)}>
				<ButtonLink to={AppRoutes.TODAY}>{t('app.goHome')}</ButtonLink>
			</Empty>
		</Page>
	)
}

const OwnerOnly = ({ children }: { children: ReactNode }) =>
	useIsOwner() ? children : <Notice text="app.notAllowed" />

const SignedIn = () => {
	const { pathname } = useLocation()
	const { user, farmUuid } = useSession()

	useEffect(() => {
		removeOldPushWorker().catch(console.warn)
		// With the screens already on the phone, losing signal later does not close any door.
		const timer = setTimeout(() => {
			for (const { load } of SCREENS) load().catch(() => {})
		}, 3000)
		return () => clearTimeout(timer)
	}, [])

	// The admin has no farm of their own: first choose which one to look at.
	if (user?.role === 'admin' && !farmUuid && pathname !== AppRoutes.FARMS) {
		return <Navigate to={AppRoutes.FARMS} replace />
	}
	return <Shell />
}

export const App = () => {
	const { user, ready } = useSession()
	const location = useLocation()

	if (!ready) return <Opening />

	return (
		<>
			<Suspense fallback={<Opening />}>
				{user ? (
					<Routes>
						<Route path={AppRoutes.LOGIN} element={<LoginPage />} />
						<Route element={<SignedIn />}>
							<Route path={AppRoutes.TODAY} element={<TodayPage />} />
							<Route path="/dashboard" element={<Navigate to={AppRoutes.TODAY} replace />} />
							{SCREENS.map(({ path, owner, Page: Screen }) => (
								<Route
									key={path}
									path={path}
									element={
										owner ? (
											<OwnerOnly>
												<Screen />
											</OwnerOnly>
										) : (
											<Screen />
										)
									}
								/>
							))}
							<Route path="*" element={<Notice text="app.notFound" />} />
						</Route>
					</Routes>
				) : (
					<Routes>
						<Route path={AppRoutes.LOGIN} element={<LoginPage />} />
						<Route path={AppRoutes.ANIMAL} element={<PublicAnimalPage />} />
						<Route
							path="*"
							element={
								<Navigate
									to={AppRoutes.LOGIN}
									state={{ from: location.pathname + location.search }}
									replace
								/>
							}
						/>
					</Routes>
				)}
			</Suspense>
			<Messages />
		</>
	)
}
