import clsx from 'clsx'

import type { TagLook } from '@/lib/health'

const FIT = [0.586, 0.586, 0.586, 0.586, 0.46, 0.37, 0.31, 0.27]

/**
 * An animal, wherever it appears: its ear tag with the number on it. Yellow says it is well, so for a
 * known animal always pass the `look` that `useHowItIs` gives.
 */
export const EarTag = ({
	number,
	size = 58,
	look,
	className,
}: {
	number: string
	size?: number
	look?: TagLook
	className?: string
}) => (
	<span
		className={clsx('ear-tag', className)}
		data-look={look}
		style={{ '--s': `${size}px`, '--k': FIT[number.length] ?? 0.22 } as React.CSSProperties}
	>
		{number.length > 10 ? `${number.slice(0, 9)}…` : number}
	</span>
)
