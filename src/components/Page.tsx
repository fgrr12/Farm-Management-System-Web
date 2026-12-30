import clsx from 'clsx'
import { type ComponentProps, type ReactNode, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useSession } from '@/store/useSession'
import { useUi } from '@/store/useUi'

import { Button, Icon, Loaded } from './ui'

const headerButton =
	'relative inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-lg px-2 font-bold hover:bg-black/10 dark:hover:bg-white/10'

const MainTools = () => {
	const { t } = useTranslation()
	const unread = useUi(({ notices }) => notices.filter(({ read }) => !read).length)

	return (
		<>
			<button
				type="button"
				className={headerButton}
				onClick={() => useUi.setState({ voiceOpen: true })}
			>
				<Icon icon="icon-[ph--microphone-bold]" />
				<span className="max-[359px]:sr-only">{t('voice.talk')}</span>
			</button>
			<Link
				to={AppRoutes.NOTIFICATIONS}
				className={headerButton}
				aria-label={unread ? t('notices.unread', { count: unread }) : t('notices.title')}
			>
				<Icon icon="icon-[ph--bell-bold]" className="size-7" />
				{unread > 0 && (
					<span className="absolute top-0.5 right-0.5 grid min-w-6 place-items-center rounded-full bg-[#b3140f] px-1.5 text-sm font-extrabold text-white">
						{unread > 9 ? '9+' : unread}
					</span>
				)}
			</Link>
		</>
	)
}

/** Where the person came from, or `to` if the app was opened right here. */
export const useGoBack = (to = '') => {
	const navigate = useNavigate()
	return () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(to, { replace: true }))
}

/**
 * A screen. Main screens (the ones on the bar) show the voice and notice buttons; the rest pass
 * `back`, the place to go when there is no history. `footer` is the black bar with the save button.
 */
export const Page = ({
	title,
	subtitle,
	back,
	action,
	footer,
	onSubmit,
	wide,
	children,
}: {
	title: string
	subtitle?: ReactNode
	back?: string
	action?: ReactNode
	footer?: ReactNode
	onSubmit?: () => void
	wide?: boolean
	children: ReactNode
}) => {
	const { t } = useTranslation()
	const goBack = useGoBack(back)
	const signedIn = useSession(({ user }) => user !== null)
	const width = wide ? 'max-w-5xl xl:max-w-7xl' : 'max-w-2xl'

	useEffect(() => {
		document.title = [...new Set([title, t('app.name')])].join(' · ')
	}, [title, t])

	const body = (
		<>
			<main
				id="content"
				className={clsx(
					'mx-auto px-[18px] pt-4 lg:px-8',
					footer ? 'pb-48' : 'pb-32 lg:pb-16',
					width
				)}
			>
				{children}
			</main>
			{footer && (
				<div
					className={clsx(
						'on-bar no-print fixed inset-x-0 bottom-0 z-20 bg-bar text-on-bar',
						signedIn && 'lg:left-64'
					)}
				>
					<div
						className={clsx(
							'mx-auto space-y-3 px-[18px] pt-3.5 pb-[max(16px,env(safe-area-inset-bottom))] lg:px-8',
							width
						)}
					>
						{footer}
					</div>
				</div>
			)}
		</>
	)

	return (
		<>
			<header className="no-print bg-header pt-[env(safe-area-inset-top)] text-on-header">
				<div
					className={clsx(
						'mx-auto flex min-h-[82px] items-center gap-2 px-[18px] py-3 lg:px-8',
						width
					)}
				>
					{back && (
						<button
							type="button"
							className={clsx(headerButton, '-ml-2')}
							aria-label={t('actions.back')}
							onClick={goBack}
						>
							<Icon icon="icon-[ph--arrow-left-bold]" className="size-7" />
						</button>
					)}
					<div className="min-w-0 flex-1">
						<h1 className="text-[1.6rem] leading-tight font-extrabold break-words">{title}</h1>
						{subtitle && <p className="text-[0.97rem] font-medium">{subtitle}</p>}
					</div>
					{action}
					{!back && signedIn && <MainTools />}
				</div>
			</header>
			{onSubmit ? (
				<form
					noValidate
					onSubmit={(event) => {
						event.preventDefault()
						onSubmit()
					}}
				>
					{body}
				</form>
			) : (
				body
			)}
		</>
	)
}

/** A screen that cannot be drawn until something is read, such as a form to edit. */
export const LoadedPage = <T,>({
	title,
	back,
	query,
	children,
}: {
	title: string
	back: string
	query: ComponentProps<typeof Loaded<T>>['query']
	children: (data: T) => ReactNode
}) =>
	query.data !== undefined ? (
		children(query.data)
	) : (
		<Page title={title} back={back}>
			<Loaded query={query}>{() => null}</Loaded>
		</Page>
	)

/** The yellow button that ends every form. */
export const SaveButton = ({ busy, children }: { busy: boolean; children: ReactNode }) => (
	<Button type="submit" look="tag" big busy={busy} className="w-full">
		{children}
	</Button>
)
