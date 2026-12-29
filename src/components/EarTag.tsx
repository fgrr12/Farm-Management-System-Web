import clsx from 'clsx'

const FIT = [0.586, 0.586, 0.586, 0.586, 0.46, 0.37, 0.31, 0.27]

/** An animal, wherever it appears: its yellow ear tag with the number on it. */
export const EarTag = ({
	number,
	size = 58,
	gone,
	className,
}: {
	number: string
	size?: number
	gone?: boolean
	className?: string
}) => (
	<span
		className={clsx('ear-tag', className)}
		data-gone={gone || undefined}
		style={{ '--s': `${size}px`, '--k': FIT[number.length] ?? 0.22 } as React.CSSProperties}
	>
		{number.length > 10 ? `${number.slice(0, 9)}…` : number}
	</span>
)
