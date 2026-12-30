import clsx from 'clsx'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useSession } from '@/store/useSession'
import { showToast } from '@/store/useUi'

import { queryClient } from '@/api/client'
import { useAnimals, useFarm, useMilking, useSave, useToday } from '@/api/hooks'

import { AnimalPicker } from '@/components/AnimalPicker'
import { EarTag } from '@/components/EarTag'
import { MilkingDrafts } from '@/components/MilkingDrafts'
import { Page, SaveButton } from '@/components/Page'
import { useHowItIs } from '@/components/StatusText'
import { Button, Choice, Empty, Icon, Loaded } from '@/components/ui'

import { byNumber, formatNumber, friendlyDate, parseDecimal, today } from '@/lib/format'
import type { TagLook } from '@/lib/health'
import { type Draft, draftKey, looksWrong, readDraft, summarize, writeDraft } from '@/lib/milking'
import type { MilkingRow, Session } from '@/types'

const focusNext = (input: HTMLInputElement) => {
	const boxes = [...document.querySelectorAll<HTMLInputElement>('[data-milk]')]
	const next = boxes[boxes.indexOf(input) + 1]
	if (next) next.focus()
	else input.blur()
}

const Cow = ({
	number,
	row,
	text,
	unit,
	noSaleUntil,
	look,
	onChange,
}: {
	number: string
	row: MilkingRow
	text: string
	unit: string
	noSaleUntil?: string
	look?: TagLook
	onChange: (text: string) => void
}) => {
	const { t } = useTranslation()
	const quantity = parseDecimal(text)
	const invalid = Number.isNaN(quantity)
	const doubtful = quantity !== null && !invalid && looksWrong(quantity, row.previous)

	return (
		<li className="flex items-center gap-3.5 py-1.5">
			<EarTag number={number} look={look} />
			<div className="min-w-0 flex-1 text-[0.94rem] leading-tight">
				{row.previous !== null && (
					<p className="text-muted">
						{t('milking.before', { amount: `${formatNumber(row.previous)} ${unit}` })}
					</p>
				)}
				{noSaleUntil && <p className="font-bold text-bad">{t('milking.medicine')}</p>}
				{(invalid || doubtful) && (
					<p role="alert" className="font-bold text-bad">
						{invalid ? t('errors.number') : t('milking.sure')}
					</p>
				)}
			</div>
			<div className="control flex w-32 shrink-0 items-center gap-1.5" aria-invalid={invalid}>
				<input
					data-milk
					type="text"
					inputMode="decimal"
					autoComplete="off"
					enterKeyHint="next"
					aria-label={t('milking.amountOf', { number })}
					value={text}
					onChange={(event) => onChange(event.target.value)}
					onFocus={(event) => event.target.select()}
					onKeyDown={(event) => {
						if (event.key !== 'Enter') return
						event.preventDefault()
						focusNext(event.currentTarget)
					}}
					className="h-12 w-full bg-transparent text-right text-[1.4rem] font-extrabold outline-none"
				/>
				<span className="text-muted">{unit}</span>
			</div>
		</li>
	)
}

const Sheet = ({
	date,
	session,
	rows,
	draft,
	setDraft,
}: {
	date: string
	session: Session
	rows: MilkingRow[]
	draft: Draft
	setDraft: (draft: Draft) => void
}) => {
	const { t } = useTranslation()
	const animals = useAnimals().data ?? []
	const howItIs = useHowItIs()
	const attention = useToday(today()).data?.attention
	const unit = useFarm().data?.farm.liquidUnit ?? 'L'
	const [adding, setAdding] = useState(false)

	const known = new Set(rows.map(({ animalUuid }) => animalUuid))
	const added = Object.keys(draft)
		.filter((uuid) => !known.has(uuid))
		.map((animalUuid) => ({ animalUuid, quantity: null, previous: null }))
	const all = [...rows, ...added]
		.map((row) => {
			const animal = animals.find(({ uuid }) => uuid === row.animalUuid)
			return { row, animalId: animal?.animalId ?? '', look: animal && howItIs(animal).look }
		})
		.filter(({ animalId }) => animalId)
		.sort(byNumber)
	const { textOf } = summarize(rows, draft)

	if (adding) {
		const listed = new Set(all.map(({ row }) => row.animalUuid))
		return (
			<div className="mt-5">
				<div className="mb-3 flex items-center justify-between gap-3">
					<h2 className="text-xl font-extrabold">{t('milking.whichCow')}</h2>
					<Button look="outline" onClick={() => setAdding(false)}>
						{t('actions.cancel')}
					</Button>
				</div>
				<AnimalPicker
					only={({ uuid, gender }) => gender === 'Female' && !listed.has(uuid)}
					emptyText={t('milking.noMoreCows')}
					onPick={({ uuid }) => {
						setDraft({ ...draft, [uuid]: '' })
						setAdding(false)
					}}
				/>
			</div>
		)
	}

	return (
		<>
			{all.length === 0 ? (
				<Empty icon="icon-[ph--drop-bold]" title={t('milking.empty')} />
			) : (
				<ul className="rows mt-3" key={`${date}-${session}`}>
					{all.map(({ row, animalId, look }) => (
						<Cow
							key={row.animalUuid}
							number={animalId}
							look={look}
							row={row}
							text={textOf(row)}
							unit={unit}
							noSaleUntil={
								attention?.find(({ animalUuid }) => animalUuid === row.animalUuid)
									?.withdrawalEndDate ?? undefined
							}
							onChange={(text) => setDraft({ ...draft, [row.animalUuid]: text })}
						/>
					))}
				</ul>
			)}
			<Button
				look="outline"
				icon="icon-[ph--plus-bold]"
				className="mt-5 w-full"
				onClick={() => setAdding(true)}
			>
				{t('milking.addCow')}
			</Button>
		</>
	)
}

export default function MilkingPage() {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const farmUuid = useSession((state) => state.farmUuid)
	const unit = useFarm().data?.farm.liquidUnit ?? 'L'
	const { save, saving } = useSave()

	const [params, setParams] = useSearchParams()
	const { key: visit } = useLocation()
	const [now] = useState(() => ({
		date: today(),
		session: (new Date().getHours() < 12 ? 'morning' : 'afternoon') as Session,
	}))
	const date = params.get('date') ?? now.date
	const session = (params.get('session') as Session | null) ?? now.session
	const show = (next: { date?: string; session?: Session }) =>
		setParams({ date, session, ...next }, { replace: true })

	const key = draftKey(farmUuid, date, session)
	// Read again on every visit: a milking sent back to be corrected lands in the same draft.
	const draftId = `${key} ${visit}`
	const [{ draftOf, draft }, setState] = useState(() => ({
		draftOf: draftId,
		draft: readDraft(key),
	}))
	if (draftOf !== draftId) setState({ draftOf: draftId, draft: readDraft(key) })

	const setDraft = (next: Draft) => {
		writeDraft(key, next)
		setState({ draftOf: draftId, draft: next })
	}

	const query = useMilking(date, session)
	const rows = query.data ?? []
	const { cows, total, hasError, entries } = summarize(rows, draft)

	const submit = async () => {
		if (hasError) {
			document.querySelector<HTMLElement>('[aria-invalid="true"] input')?.focus()
			return
		}
		if (cows === 0 && !entries.some(({ quantity }) => quantity === null)) {
			showToast(t('milking.nothing'), 'bad')
			return
		}
		if (entries.length === 0) {
			showToast(t('milking.already', { amount: `${formatNumber(total)} ${unit}` }))
			navigate(AppRoutes.TODAY)
			return
		}
		const { ok } = await save(
			{ fn: 'production', operation: 'saveMilking', params: { date, session, entries } },
			t('milking.saved', { amount: `${formatNumber(total)} ${unit}` })
		)
		if (!ok) return

		// Shows what was just written even if it is still waiting for signal.
		const written = new Map(entries.map(({ animalUuid, quantity }) => [animalUuid, quantity]))
		queryClient.setQueryData<MilkingRow[]>(
			['production', 'getMilking', farmUuid, { date, session }],
			[
				...rows.map((row) =>
					written.has(row.animalUuid)
						? { ...row, quantity: written.get(row.animalUuid) ?? null }
						: row
				),
				...entries
					.filter(({ animalUuid }) => !rows.some((row) => row.animalUuid === animalUuid))
					.map((entry) => ({ ...entry, previous: null })),
			]
		)
		setDraft({})
		navigate(AppRoutes.TODAY)
	}

	return (
		<Page
			title={t('milking.title', { date: friendlyDate(date) })}
			subtitle={t('milking.help')}
			back={AppRoutes.TODAY}
			onSubmit={submit}
			footer={
				<>
					<div className="flex items-baseline justify-between gap-4">
						<span className="font-bold" aria-live="polite">
							{t('milking.count', { cows, of: Math.max(rows.length, cows) })}
						</span>
						<span className="big-number text-[2.1rem]">
							{formatNumber(total)} {unit}
						</span>
					</div>
					<SaveButton busy={saving}>{t('milking.save')}</SaveButton>
				</>
			}
		>
			<Choice
				hideLabel
				label={t('milking.when')}
				name="session"
				value={session}
				onChange={(value) => show({ session: value })}
				options={[
					{ value: 'morning', label: t('session.morning'), icon: 'icon-[ph--sun-horizon-bold]' },
					{ value: 'afternoon', label: t('session.afternoon'), icon: 'icon-[ph--sun-bold]' },
				]}
			/>
			<label
				className={clsx(
					'mt-3 flex min-h-12 items-center gap-2 font-bold',
					date !== today() && 'text-bad'
				)}
			>
				<Icon icon="icon-[ph--calendar-blank-bold]" />
				{t('milking.otherDay')}
				<input
					type="date"
					className="ml-auto h-12 rounded-lg bg-transparent px-1 font-bold"
					value={date}
					max={today()}
					onChange={(event) => event.target.value && show({ date: event.target.value })}
				/>
			</label>
			<MilkingDrafts except={key} />
			<Loaded query={query}>
				{(data) => (
					<Sheet date={date} session={session} rows={data} draft={draft} setDraft={setDraft} />
				)}
			</Loaded>
		</Page>
	)
}
