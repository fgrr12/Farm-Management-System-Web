import type { UseQueryResult } from '@tanstack/react-query'
import clsx from 'clsx'
import type { ComponentProps, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, type LinkProps } from 'react-router-dom'

import { errorMessage } from '@/api/client'

/** `icon` is a full class such as `icon-[ph--drop-fill]`, so Tailwind finds it in the source. */
export const Icon = ({ icon, className }: { icon: string; className?: string }) => (
	<span aria-hidden="true" className={clsx(icon, 'shrink-0', className ?? 'size-6')} />
)

type Look = 'primary' | 'outline' | 'danger' | 'plain' | 'tag'

const LOOKS: Record<Look, string> = {
	primary: 'bg-primary text-on-primary hover:opacity-90 active:opacity-80',
	outline: 'border-[2.5px] border-edge bg-ground text-ink hover:bg-panel active:bg-line',
	danger: 'border-[2.5px] border-bad bg-ground text-bad hover:bg-panel active:bg-line',
	plain: '!px-2 text-ink underline decoration-2 underline-offset-4 hover:bg-panel',
	// Only on the black bar.
	tag: 'bg-tag text-tag-ink hover:opacity-90 active:opacity-80',
}

const buttonClass = (look: Look, big?: boolean, className?: string) =>
	clsx(
		'inline-flex items-center justify-center gap-2.5 rounded-control px-5 text-center font-bold leading-tight transition-opacity disabled:opacity-50',
		big ? 'min-h-[58px] text-lg' : 'min-h-[54px]',
		LOOKS[look],
		className
	)

interface Dressing {
	look?: Look
	big?: boolean
	icon?: string
}

export const Button = ({
	look = 'primary',
	big,
	icon,
	busy,
	className,
	children,
	disabled,
	...props
}: ComponentProps<'button'> & Dressing & { busy?: boolean }) => (
	<button
		type="button"
		{...props}
		disabled={disabled || busy}
		aria-busy={busy || undefined}
		className={buttonClass(look, big, clsx(className, busy && 'waiting'))}
	>
		{icon && <Icon icon={icon} />}
		{children}
	</button>
)

export const ButtonLink = ({
	look = 'primary',
	big,
	icon,
	className,
	children,
	...props
}: LinkProps & Dressing) => (
	<Link {...props} className={buttonClass(look, big, className)}>
		{icon && <Icon icon={icon} />}
		{children}
	</Link>
)

export const Section = ({
	title,
	action,
	children,
	className,
}: {
	title: string
	action?: ReactNode
	children: ReactNode
	className?: string
}) => (
	<section className={clsx('mt-8', className)}>
		<div className="mb-1 flex min-h-11 items-center justify-between gap-4">
			<h2 className="text-xl font-extrabold">{title}</h2>
			{action}
		</div>
		{children}
	</section>
)

/** The one list row of the app: something on the left, two lines, something on the right. */
export const Row = ({
	to,
	state,
	lead,
	title,
	detail,
	bad,
	trail,
}: {
	to?: string
	state?: unknown
	lead?: ReactNode
	title: ReactNode
	detail?: ReactNode
	bad?: boolean
	trail?: ReactNode
}) => {
	const body = (
		<>
			{lead}
			<span className="min-w-0 flex-1">
				<span className="block font-bold break-words">{title}</span>
				{detail && (
					<span className={clsx('block text-[0.94rem]', bad ? 'font-bold text-bad' : 'text-muted')}>
						{detail}
					</span>
				)}
			</span>
			{trail}
			{to && <Icon icon="icon-[ph--caret-right-bold]" className="size-5" />}
		</>
	)
	const look = 'flex min-h-[74px] items-center gap-3.5 py-2'

	return to ? (
		<Link to={to} state={state} className={clsx(look, 'hover:bg-panel')}>
			{body}
		</Link>
	) : (
		<div className={look}>{body}</div>
	)
}

export const Empty = ({
	icon,
	title,
	children,
}: {
	icon: string
	title: string
	children?: ReactNode
}) => (
	<div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
		<Icon icon={icon} className="size-12" />
		<p className="max-w-sm text-lg font-bold">{title}</p>
		{children}
	</div>
)

const Waiting = () => {
	const { t } = useTranslation()
	return (
		<div role="status" className="py-4">
			<span className="sr-only">{t('actions.loading')}</span>
			{[0, 1, 2, 3, 4].map((row) => (
				<div key={row} className="waiting flex items-center gap-3.5 border-b border-line py-2">
					<div className="size-[58px] rounded-lg bg-panel" />
					<div className="flex-1 space-y-2">
						<div className="h-4 w-3/5 rounded bg-panel" />
						<div className="h-3.5 w-2/5 rounded bg-panel" />
					</div>
				</div>
			))}
		</div>
	)
}

/** Loading, failed or there: every screen that reads something goes through here. */
export const Loaded = <T,>({
	query,
	children,
}: {
	query: Pick<UseQueryResult<T>, 'data' | 'error' | 'refetch' | 'fetchStatus'>
	children: (data: T) => ReactNode
}) => {
	const { t } = useTranslation()
	if (query.data !== undefined) return <>{children(query.data)}</>
	if (query.error || query.fetchStatus === 'paused') {
		return (
			<Empty
				icon="icon-[ph--wifi-slash-bold]"
				title={query.error ? errorMessage(query.error) : t('offline.nothingSaved')}
			>
				<Button look="outline" onClick={() => query.refetch()}>
					{t('actions.retry')}
				</Button>
			</Empty>
		)
	}
	return <Waiting />
}

/** Small buttons in a line: filters and shortcuts. */
export const chipClass = (on = false) =>
	clsx(
		'min-h-12 rounded-control border-[2.5px] font-bold first-letter:uppercase',
		on ? 'border-primary bg-primary text-on-primary' : 'border-edge bg-ground hover:bg-panel'
	)

/** Big buttons where only one can be on. For two to eleven answers, instead of a drop-down. */
export const Choice = <T extends string>({
	label,
	name,
	value,
	onChange,
	options,
	columns = 'grid-cols-2',
	hideLabel,
	error,
}: {
	label: string
	name: string
	value: T | undefined
	onChange: (value: T) => void
	options: { value: T; label: string; icon?: string }[]
	columns?: string
	hideLabel?: boolean
	/** Already said in words, under the options. */
	error?: string
}) => (
	<fieldset>
		<legend className={hideLabel ? 'sr-only' : 'mb-2 font-bold'}>{label}</legend>
		<div className={clsx('grid gap-2.5', columns)}>
			{options.map((option) => (
				<label
					key={option.value}
					className={clsx(
						'flex min-h-[54px] items-center gap-2.5 rounded-control border-[2.5px] px-3.5 py-2 leading-tight font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-edge',
						option.value === value
							? 'border-primary bg-primary text-on-primary'
							: 'border-edge bg-ground hover:bg-panel'
					)}
				>
					<input
						type="radio"
						name={name}
						className="sr-only"
						checked={option.value === value}
						onChange={() => onChange(option.value)}
					/>
					{option.icon && <Icon icon={option.icon} />}
					{option.label}
				</label>
			))}
		</div>
		{error && (
			<p role="alert" className="mt-1.5 font-bold text-bad">
				{error}
			</p>
		)}
	</fieldset>
)

export const CheckBox = ({
	checked,
	onChange,
	label,
	children,
}: {
	checked: boolean
	onChange: (checked: boolean) => void
	/** Read aloud when the words next to it are not enough. */
	label?: string
	children?: ReactNode
}) => (
	<label
		className={clsx(
			'flex min-h-[54px] items-center gap-3.5 has-focus-visible:rounded has-focus-visible:outline-3 has-focus-visible:outline-edge',
			// Alone it is still as wide as a thumb.
			children ? 'flex-1' : 'w-[54px] shrink-0'
		)}
	>
		<input
			type="checkbox"
			className="sr-only"
			aria-label={label}
			checked={checked}
			onChange={(event) => onChange(event.target.checked)}
		/>
		<span
			className={clsx(
				'grid size-8 shrink-0 place-items-center rounded-lg border-[2.5px]',
				checked ? 'border-primary bg-primary text-on-primary' : 'border-edge bg-ground'
			)}
		>
			{checked && <Icon icon="icon-[ph--check-bold]" className="size-5" />}
		</span>
		{children}
	</label>
)
