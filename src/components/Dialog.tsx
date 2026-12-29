import { type ReactNode, useEffect, useRef } from 'react'

/** The browser's own dialog: focus stays inside, Escape closes, the page behind is out of reach. */
export const Dialog = ({
	label,
	onClose,
	children,
}: {
	label: string
	onClose: () => void
	children: ReactNode
}) => {
	const ref = useRef<HTMLDialogElement>(null)

	useEffect(() => {
		const dialog = ref.current
		dialog?.showModal()
		return () => dialog?.close()
	}, [])

	return (
		<dialog
			ref={ref}
			aria-label={label}
			onCancel={(event) => {
				event.preventDefault()
				onClose()
			}}
			className="rise fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto [scrollbar-color:var(--muted)_transparent] [scrollbar-width:thin] rounded-t-2xl bg-ground p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-ink sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-2xl sm:p-6"
		>
			{children}
		</dialog>
	)
}
