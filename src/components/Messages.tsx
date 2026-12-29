import { useRegisterSW } from 'virtual:pwa-register/react'
import clsx from 'clsx'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { useUi } from '@/store/useUi'

import { Dialog } from './Dialog'
import { Button, Icon } from './ui'

const Toast = () => {
	const { t } = useTranslation()
	const toast = useUi((state) => state.toast)

	useEffect(() => {
		if (!toast) return
		// Bad news stays longer: it has to be read, not noticed. So does what can be undone.
		const timer = setTimeout(
			() => useUi.setState({ toast: null }),
			toast.tone === 'bad' || toast.undo ? 9000 : 4000
		)
		return () => clearTimeout(timer)
	}, [toast])

	return (
		<div aria-live="polite" className="no-print">
			{toast && (
				<div
					key={toast.id}
					// As a popover it is drawn over an open dialog too, where most errors happen.
					popover="manual"
					ref={(element) => element?.showPopover?.()}
					className={clsx(
						'rise fixed inset-x-3 top-[max(12px,env(safe-area-inset-top))] bottom-auto z-50 mx-auto my-0 flex w-[calc(100%-1.5rem)] max-w-md items-center gap-3 rounded-control border-[2.5px] border-white py-1.5 pr-1.5 pl-4 text-lg font-bold text-white shadow-[0_8px_24px_rgb(0_0_0/0.3)]',
						toast.tone === 'bad' ? 'bg-[#b3140f]' : 'bg-[#146c36]'
					)}
				>
					<Icon
						icon={
							toast.tone === 'bad'
								? 'icon-[ph--warning-circle-bold]'
								: 'icon-[ph--check-circle-bold]'
						}
						className="size-7"
					/>
					<span className="flex-1 leading-tight">{toast.message}</span>
					{toast.undo && (
						<button
							type="button"
							className="min-h-12 rounded-lg px-2.5 underline underline-offset-4 hover:bg-black/20"
							onClick={() => {
								useUi.setState({ toast: null })
								toast.undo?.()
							}}
						>
							{t('actions.undo')}
						</button>
					)}
					<button
						type="button"
						aria-label={t('actions.close')}
						className="grid size-12 place-items-center rounded-lg hover:bg-black/20"
						onClick={() => useUi.setState({ toast: null })}
					>
						<Icon icon="icon-[ph--x-bold]" />
					</button>
				</div>
			)}
		</div>
	)
}

const Question = () => {
	const { t } = useTranslation()
	const question = useUi((state) => state.question)
	if (!question) return null

	return (
		<Dialog label={question.title} onClose={() => question.answer(false)}>
			<h2 className="text-2xl leading-tight font-extrabold">{question.title}</h2>
			{question.message && <p className="mt-2 text-lg">{question.message}</p>}
			<div className="mt-6 flex flex-col gap-3">
				<Button
					look={question.danger ? 'danger' : 'primary'}
					big
					onClick={() => question.answer(true)}
				>
					{question.accept}
				</Button>
				<Button look="outline" big onClick={() => question.answer(false)}>
					{question.refuse ?? t('actions.no')}
				</Button>
			</div>
		</Dialog>
	)
}

/** A new version waits for a tap: reloading by itself could eat what someone is typing. */
const Update = () => {
	const { t } = useTranslation()
	const {
		needRefresh: [ready],
		updateServiceWorker,
	} = useRegisterSW()
	if (!ready) return null

	return (
		<div className="no-print rise fixed inset-x-3 bottom-24 z-30 mx-auto flex max-w-md items-center gap-3 rounded-control border-[2.5px] border-edge bg-ground p-3 pl-4 lg:right-6 lg:bottom-6 lg:left-auto">
			<p className="flex-1 font-bold">{t('app.newVersion')}</p>
			<Button onClick={() => updateServiceWorker()}>{t('app.update')}</Button>
		</div>
	)
}

export const Messages = () => (
	<>
		<Toast />
		<Question />
		<Update />
	</>
)
