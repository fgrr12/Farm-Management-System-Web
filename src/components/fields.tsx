import clsx from 'clsx'
import { type ComponentProps, type ReactNode, useId } from 'react'
import { useTranslation } from 'react-i18next'

interface Frame {
	label: string
	/** A key of the texts file; zod schemas carry keys as messages. */
	error?: string
	hint?: string
	optional?: boolean
}

const useFrame = ({ label, error, hint, optional }: Frame) => {
	const id = useId()
	const { t } = useTranslation()
	const noteId = `${id}-note`
	const note = error ? t(error as 'errors.required') : hint

	return {
		control: {
			id,
			'aria-invalid': error ? true : undefined,
			'aria-describedby': note ? noteId : undefined,
		},
		wrap: (control: ReactNode) => (
			<div className="min-w-0">
				<label htmlFor={id} className="mb-1.5 block font-bold">
					{label}
					{optional && <span className="font-medium text-muted"> ({t('form.optional')})</span>}
				</label>
				{control}
				{note && (
					<p
						id={noteId}
						role={error ? 'alert' : undefined}
						className={clsx('mt-1.5 text-[0.94rem]', error ? 'font-bold text-bad' : 'text-muted')}
					>
						{note}
					</p>
				)}
			</div>
		),
	}
}

export const TextField = ({
	label,
	error,
	hint,
	optional,
	className,
	...props
}: ComponentProps<'input'> & Frame) => {
	const { control, wrap } = useFrame({ label, error, hint, optional })
	return wrap(<input {...control} {...props} className={clsx('control', className)} />)
}

/** Numbers are typed in a text box with the number pad: it takes "12,5" and never scrolls away. */
export const NumberField = ({
	unit,
	label,
	error,
	hint,
	optional,
	...props
}: ComponentProps<'input'> & Frame & { unit?: string }) => {
	const { control, wrap } = useFrame({ label, error, hint, optional })
	return wrap(
		<div className="control flex items-center gap-2" aria-invalid={control['aria-invalid']}>
			<input
				{...control}
				type="text"
				inputMode="decimal"
				autoComplete="off"
				{...props}
				className="h-12 w-full bg-transparent outline-none"
			/>
			{unit && <span className="shrink-0 text-muted">{unit}</span>}
		</div>
	)
}

export const SelectField = ({
	label,
	error,
	hint,
	optional,
	children,
	...props
}: ComponentProps<'select'> & Frame) => {
	const { control, wrap } = useFrame({ label, error, hint, optional })
	return wrap(
		<div className="relative">
			<select {...control} {...props} className="control appearance-none pr-12">
				{children}
			</select>
			<span
				aria-hidden="true"
				className="icon-[ph--caret-down-bold] pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2"
			/>
		</div>
	)
}

export const AreaField = ({
	label,
	error,
	hint,
	optional,
	...props
}: ComponentProps<'textarea'> & Frame) => {
	const { control, wrap } = useFrame({ label, error, hint, optional })
	return wrap(<textarea rows={3} {...control} {...props} className="control py-3" />)
}

/** Fields few people need, folded away so the form looks as short as it is. */
export const MoreFields = ({
	title,
	open,
	children,
}: {
	title: string
	open?: boolean
	children: ReactNode
}) => (
	<details open={open} className="group border-y border-line">
		<summary className="flex min-h-[58px] list-none items-center justify-between font-bold [&::-webkit-details-marker]:hidden">
			{title}
			<span
				aria-hidden="true"
				className="icon-[ph--caret-down-bold] size-5 transition-transform group-open:rotate-180"
			/>
		</summary>
		<div className="space-y-5 pt-1 pb-6">{children}</div>
	</details>
)
