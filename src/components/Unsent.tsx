import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { useSession } from '@/store/useSession'
import { ask } from '@/store/useUi'
import { dropUnsent, type Unsent as Item, useUnsent } from '@/store/useUnsent'

import type { Call } from '@/api/client'
import { useAnimals } from '@/api/hooks'

import { capitalize, formatNumber, friendlyDate } from '@/lib/format'
import { draftFrom, draftKey, milkingPath, readDraft, writeDraft } from '@/lib/milking'
import type { HealthRecordType } from '@/types'
import { Dialog } from './Dialog'
import { Button, Icon } from './ui'

const KINDS = ['health', 'animals', 'tasks', 'calendar'] as const

/** Everything that was written, so it can be done again by hand if it never goes through. */
const useDescribe = () => {
	const { t } = useTranslation()
	const animals = useAnimals().data
	const numberOf = (uuid: string) => animals?.find((animal) => animal.uuid === uuid)?.animalId

	return ({ fn, operation, params = {} }: Call): { title: string; detail: string } => {
		const all = params as Record<string, any>
		if (operation === 'saveMilking') {
			return {
				title: t('milking.title', { date: friendlyDate(all.date) }),
				detail: [
					t(`session.${all.session as 'morning'}`),
					...all.entries.map(
						(entry: { animalUuid: string; quantity: number | null }) =>
							`${numberOf(entry.animalUuid) ?? '?'}: ${entry.quantity === null ? '—' : formatNumber(entry.quantity)}`
					),
				].join(' · '),
			}
		}

		const data =
			Object.values(all).find(
				(value) => value && typeof value === 'object' && !Array.isArray(value)
			) ?? all
		const kind = KINDS.find((name) => name === fn)
		return {
			title: kind ? t(`voice.kinds.${kind}`) : t('unsent.change'),
			detail: [
				...(all.animalUuids ?? [data.animalUuid]).map(numberOf),
				data.animalId ?? (fn === 'animals' && numberOf(data.uuid)),
				data.title ?? data.name,
				data.type && fn === 'health' && t(`healthType.${data.type as HealthRecordType}`),
				data.date && capitalize(friendlyDate(data.date)),
				...new Set([data.reason, data.medication]),
				data.dosage,
				data.description || data.notes,
			]
				.filter(Boolean)
				.join(' · '),
		}
	}
}

/** What the backend refused after the person had gone on with something else. */
export const Unsent = () => {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const { user, farmUuid } = useSession()
	const all = useUnsent(({ items }) => items)
	const [open, setOpen] = useState(false)
	const describe = useDescribe()
	const { mutate } = useMutation<unknown, Error, Call>({ mutationKey: ['api'] })

	const items = all.filter(({ userUuid }) => userUuid === user?.uuid)
	if (items.length === 0) return null

	const again = (item: Item) => {
		dropUnsent(item)
		mutate(item.request)
	}

	const discard = async (item: Item) => {
		const { title, detail } = describe(item.request)
		const sure = await ask({
			title: t('unsent.discardQuestion'),
			message: [title, detail].filter(Boolean).join(' · '),
			accept: t('actions.delete'),
			danger: true,
		})
		if (sure) dropUnsent(item)
	}

	/** Back to the milking sheet, with the numbers in their boxes. */
	const correct = (item: Item) => {
		const { date, session, entries } = item.request.params as any
		const key = draftKey(farmUuid, date, session)
		// What was typed since then wins.
		writeDraft(key, { ...draftFrom(entries), ...readDraft(key) })
		dropUnsent(item)
		setOpen(false)
		navigate(milkingPath(date, session))
	}

	return (
		<>
			<button
				type="button"
				className="no-print flex min-h-12 w-full items-center justify-center gap-2.5 bg-[#b3140f] px-4 py-2 font-bold text-white"
				onClick={() => setOpen(true)}
			>
				<Icon icon="icon-[ph--warning-circle-bold]" />
				{t('unsent.bar', { count: items.length })}
				<span className="underline underline-offset-4">{t('unsent.see')}</span>
			</button>
			{open && (
				<Dialog label={t('unsent.title')} onClose={() => setOpen(false)}>
					<h2 className="text-2xl leading-tight font-extrabold">{t('unsent.title')}</h2>
					<ul className="rows mt-2">
						{items.map((item) => {
							const { title, detail } = describe(item.request)
							return (
								<li key={item.request.requestId} className="py-4">
									<p className="text-lg leading-tight font-bold">{title}</p>
									<p className="mt-0.5 break-words">{detail}</p>
									<p className="mt-0.5 font-bold text-bad">{item.reason}</p>
									<div className="mt-3 flex flex-wrap gap-2.5">
										<Button onClick={() => again(item)}>{t('actions.retry')}</Button>
										{item.request.operation === 'saveMilking' && (
											<Button look="outline" onClick={() => correct(item)}>
												{t('unsent.correct')}
											</Button>
										)}
										<Button look="danger" onClick={() => discard(item)}>
											{t('unsent.discard')}
										</Button>
									</div>
								</li>
							)
						})}
					</ul>
					<Button look="outline" big className="mt-5 w-full" onClick={() => setOpen(false)}>
						{t('actions.close')}
					</Button>
				</Dialog>
			)}
		</>
	)
}
