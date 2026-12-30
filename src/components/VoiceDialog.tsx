import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { showToast, useUi } from '@/store/useUi'

import { call, errorMessage } from '@/api/client'
import { useAnimals, useFarm, useSave } from '@/api/hooks'

import { capitalize, formatNumber, friendlyDate, weightUnit } from '@/lib/format'
import { HEALTH_ICONS, type TagLook, timesPerDayText } from '@/lib/health'
import {
	aboutOf,
	type Entry,
	entriesOf,
	type Item,
	KINDS,
	type Operations,
	ofAnimal,
	without,
} from '@/lib/voice'
import { Dialog } from './Dialog'
import { EarTag } from './EarTag'
import { useHowItIs } from './StatusText'
import { Button, Icon } from './ui'

const MAX_SECONDS = 60
/** Of 1. Below it there was no voice: a muted microphone, or another one than the person thinks. */
const FAINTEST_VOICE = 0.01
interface Understood {
	success: boolean
	transcription?: string
	data?: Operations
}

type Step =
	| { name: 'ready' | 'opening' | 'recording' | 'thinking' }
	| { name: 'failed'; message: string }
	| { name: 'check'; heard: string; items: Item[] }

/** iPhones record mp4, everyone else webm. */
const formatOf = () =>
	MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
		? { mimeType: 'audio/webm;codecs=opus', audioFormat: 'webm' }
		: { mimeType: 'audio/mp4', audioFormat: 'mp4' }

const toBase64 = (blob: Blob): Promise<string> =>
	new Promise((resolve, reject) => {
		const reader = new FileReader()
		reader.onload = () => resolve((reader.result as string).split(',')[1])
		reader.onerror = () => reject(reader.error)
		reader.readAsDataURL(blob)
	})

const iconOf = ({ kind, operation: { data } }: Item): string => {
	if (kind === 'production') return 'icon-[ph--drop-bold]'
	if (kind === 'health') return HEALTH_ICONS[(data.type ?? 'Checkup') as 'Checkup']
	return kind === 'calendar' ? 'icon-[ph--calendar-blank-bold]' : 'icon-[ph--check-square-bold]'
}

const EntryRow = ({
	title,
	detail,
	icon,
	tags,
	unknown,
	onRemove,
	onRemoveOne,
}: {
	title: string
	detail: string
	/** Where there is no one animal to show. */
	icon: string
	tags: { uuid: string; number: string; look?: TagLook }[]
	unknown: boolean
	onRemove: () => void
	onRemoveOne: (uuid: string) => void
}) => {
	const { t } = useTranslation()
	const only = tags.length === 1 ? tags[0] : undefined
	return (
		<li className="py-2">
			<div className="flex min-h-[58px] items-center gap-3.5">
				{only ? (
					<EarTag number={only.number} look={unknown ? 'gone' : only.look} />
				) : (
					<span className="grid w-[58px] shrink-0 place-items-center">
						<Icon icon={icon} className="size-8" />
					</span>
				)}
				<span className="min-w-0 flex-1">
					<span className="block text-lg leading-tight font-bold break-words">{title}</span>
					{detail && <span className="block text-[0.94rem] text-muted">{detail}</span>}
					{unknown && (
						<span className="mt-0.5 block font-bold text-bad">{t('voice.unknownAnimal')}</span>
					)}
				</span>
				<button
					type="button"
					aria-label={`${t('voice.remove')}: ${[only?.number, title].filter(Boolean).join(', ')}`}
					className="min-h-12 rounded-lg px-2 font-bold underline underline-offset-4 hover:bg-panel"
					onClick={onRemove}
				>
					{t('actions.remove')}
				</button>
			</div>
			{tags.length > 1 && (
				<>
					<p className="mt-1 text-[0.94rem] text-muted">{t('voice.tapToRemove')}</p>
					<ul className="mt-2 mb-1 flex flex-wrap gap-2">
						{tags.map(({ uuid, number, look }) => (
							<li key={uuid}>
								<button
									type="button"
									aria-label={t('voice.removeOne', { number })}
									className="block rounded-lg hover:opacity-80"
									onClick={() => onRemoveOne(uuid)}
								>
									<EarTag number={number} size={50} look={look} />
								</button>
							</li>
						))}
					</ul>
				</>
			)}
		</li>
	)
}

/** Say it, read back what was understood, take out what is wrong, save. Nothing is saved unseen. */
export default function VoiceDialog() {
	const { t } = useTranslation()
	const { save, saving } = useSave()
	const animals = useAnimals().data
	const howItIs = useHowItIs()
	const farm = useFarm().data
	const unit = farm?.farm.liquidUnit ?? 'L'
	const [step, setStep] = useState<Step>({ name: 'ready' })
	const [seconds, setSeconds] = useState(0)
	const recorder = useRef<MediaRecorder | null>(null)
	const closed = useRef(false)
	const levelBar = useRef<HTMLDivElement>(null)

	const stop = () => recorder.current?.state === 'recording' && recorder.current.stop()

	useEffect(() => {
		closed.current = false
		return () => {
			closed.current = true
			if (recorder.current?.state === 'recording') recorder.current.stop()
		}
	}, [])

	useEffect(() => {
		if (step.name !== 'recording') return
		const timer = setInterval(() => setSeconds((value) => value + 1), 1000)
		return () => clearInterval(timer)
	}, [step.name])

	useEffect(() => {
		if (seconds >= MAX_SECONDS && recorder.current?.state === 'recording') recorder.current.stop()
	}, [seconds])

	const close = () => useUi.setState({ voiceOpen: false })

	const understand = async (blob: Blob, audioFormat: string) => {
		setStep({ name: 'thinking' })
		try {
			const result = await call<Understood>({
				fn: 'voice',
				operation: 'previewVoiceCommand',
				params: { audioData: await toBase64(blob), audioFormat, maxDuration: MAX_SECONDS },
			})
			if (closed.current) return
			const items = KINDS.flatMap((kind) =>
				(result.data?.[kind] ?? []).map((operation) => ({ kind, operation }))
			)
			setStep(
				items.length > 0
					? { name: 'check', heard: result.transcription ?? '', items }
					: {
							name: 'failed',
							message: result.transcription
								? t('voice.notUnderstood', { text: result.transcription })
								: t('voice.nothingHeard'),
						}
			)
		} catch (error) {
			if (!closed.current) setStep({ name: 'failed', message: errorMessage(error) })
		}
	}

	const start = async () => {
		if (!navigator.onLine) {
			setStep({ name: 'failed', message: t('voice.needsSignal') })
			return
		}
		// The first time it can take seconds. With no button meanwhile, an impatient tap does nothing.
		setStep({ name: 'opening' })
		// Made within the tap, or an iPhone leaves it asleep.
		const sound = new AudioContext()
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
			if (closed.current) {
				for (const track of stream.getTracks()) track.stop()
				sound.close()
				return
			}
			const { mimeType, audioFormat } = formatOf()
			const chunks: Blob[] = []
			const next = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24_000 })
			next.ondataavailable = ({ data }) => chunks.push(data)
			const analyser = sound.createAnalyser()
			sound.createMediaStreamSource(stream).connect(analyser)
			const samples = new Float32Array(analyser.fftSize)
			const openedAt = Date.now()
			let ready = false
			let loudest = 0
			const watch = setInterval(() => {
				analyser.getFloatTimeDomainData(samples)
				const level = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
				loudest = Math.max(loudest, level)
				if (levelBar.current) levelBar.current.style.scale = `${Math.min(1, level * 2)} 1`
				// "Speak" is said once sound comes in, so that the first words are not lost.
				if (!ready && (level > 0 || Date.now() - openedAt > 2000)) {
					ready = true
					setSeconds(0)
					setStep({ name: 'recording' })
				}
			}, 60)

			next.onstop = () => {
				clearInterval(watch)
				const silent = sound.state === 'running' && loudest < FAINTEST_VOICE
				sound.close()
				for (const track of stream.getTracks()) track.stop()
				if (closed.current) return
				if (silent) setStep({ name: 'failed', message: t('voice.noSound') })
				else understand(new Blob(chunks, { type: mimeType }), audioFormat)
			}
			recorder.current = next
			next.start()
		} catch {
			sound.close()
			setStep({ name: 'failed', message: t('voice.noMicrophone') })
		}
	}

	/** The tag number; undefined when what was heard is no animal of this farm. */
	const numberOf = (uuid?: string | null) =>
		animals?.find((animal) => animal.uuid === uuid)?.animalId ??
		// One added in this same message has no number of its own yet.
		uuid?.match(/^generated-uuid-(.+)/)?.[1]

	const parentOf = (data: Item['operation']['data']) =>
		numberOf(data.parentAnimalUuid) ?? data.parentName ?? data.parentAnimalId

	const isUnknown = (item: Item): boolean => {
		const { kind, operation } = item
		if (kind === 'tasks' || kind === 'calendar') return false
		return !numberOf(aboutOf(item)) || (kind === 'relations' && !parentOf(operation.data))
	}

	const statusText = (status: string, uuid?: string | null) => {
		const isMale = animals?.find((animal) => animal.uuid === uuid)?.gender === 'Male'
		return t(`status.${status as 'sick'}`, { context: isMale ? 'male' : undefined })
	}

	/** What will be written about an animal, one thing after another. */
	const facts = ({ operation: { animalUuid, data } }: Item) => {
		const labelled = (['color', 'origin', 'birthDate', 'purchaseDate'] as const).map(
			(field) =>
				data[field] &&
				`${t(`animal.fields.${field}`)}: ${/Date$/.test(field) ? friendlyDate(data[field]) : data[field]}`
		)
		return [
			farm?.breeds.find(({ uuid }) => uuid === data.breedUuid)?.name,
			data.gender && t(`gender.${data.gender as 'Male'}`),
			data.weight &&
				`${t('animal.fields.weight')}: ${formatNumber(data.weight)} ${weightUnit(farm?.farm)}`,
			...labelled,
			data.healthStatus &&
				data.healthStatus !== 'unknown' &&
				statusText(data.healthStatus, animalUuid),
			data.soldDate && `${t('status.sold')}: ${friendlyDate(data.soldDate)}`,
			data.deathDate && `${t('status.dead')}: ${friendlyDate(data.deathDate)}`,
			data.lostDate && `${t('status.lost')}: ${friendlyDate(data.lostDate)}`,
		]
	}

	/** Who is the mother or the father of whom. */
	const familyText = ({ operation: { data } }: Item, isNew: boolean) => {
		const parent = parentOf(data) ?? '?'
		// The same the backend goes by: what the parent is, or else what was said.
		const known = animals?.find(({ uuid }) => uuid === data.parentAnimalUuid)
		const isMother = known ? known.gender === 'Female' : data.relationType === 'Mother'
		if (isNew) {
			return isMother && known
				? t('voice.calfOf', { parent })
				: `${t(isMother ? 'family.mother' : 'family.father')}: ${parent}`
		}
		const child = numberOf(data.childAnimalUuid) ?? data.childAnimalUuid ?? '?'
		return t(isMother ? 'voice.motherOf' : 'voice.fatherOf', { parent, child })
	}

	/** What happened, as it will be read later, and the rest in a second line. */
	const describe = ({ items: [item, ...more], animals: about }: Entry) => {
		const { kind, operation } = item
		const { data, animalUuid } = operation
		const several = about.length > 1 && t('voice.animals', { count: about.length })
		const lines = (title: string, ...details: unknown[]) => ({
			title: capitalize(title),
			detail: capitalize([...details, several].filter(Boolean).join(' · ')),
		})
		switch (kind) {
			case 'production': {
				const milk = t('voice.milk', { quantity: formatNumber(data.quantity), unit })
				return lines(
					several ? `${milk} ${t('voice.each')}` : milk,
					[
						data.date && friendlyDate(data.date),
						data.session && t(`voice.at.${data.session as 'morning'}`),
					]
						.filter(Boolean)
						.join(' ')
				)
			}
			case 'health': {
				const type = t(`healthType.${(data.type ?? 'Checkup') as 'Checkup'}`)
				const title: string = data.reason || data.medication || type
				const status =
					more.find((other) => other.kind === 'animals')?.operation.data.healthStatus ??
					operation.updateAnimalHealthStatus
				return lines(
					title,
					title.toLowerCase() !== type.toLowerCase() && type,
					data.medication !== title && data.medication,
					data.dosage,
					data.days && timesPerDayText(data.timesPerDay ?? 1),
					data.days && t('health.daysText', { count: data.days }),
					data.withdrawalDays && t('voice.noMilkSale', { count: data.withdrawalDays }),
					data.meatWithdrawalDays && t('voice.noMeatSale', { count: data.meatWithdrawalDays }),
					data.date && friendlyDate(data.date),
					status && t('voice.becomes', { status: statusText(status, animalUuid).toLowerCase() })
				)
			}
			case 'animals': {
				const [first, ...rest] = facts(item).filter(Boolean)
				if (operation.operation !== 'create') return lines(first ?? '', ...rest)
				const family = more.filter((other) => other.kind === 'relations')
				return lines(
					t('voice.newAnimal'),
					first,
					...rest,
					...family.map((relation) => familyText(relation, true))
				)
			}
			case 'relations':
				return lines(familyText(item, false), t('voice.kinds.relations'))
			default: {
				const date = data.dueDate ?? data.date
				return lines(
					data.title,
					t(`voice.kinds.${kind}`),
					date && friendlyDate(date.slice(0, 10)),
					data.time
				)
			}
		}
	}

	const remove = (gone: Item[]) => {
		if (step.name !== 'check') return
		const items = without(step.items, gone)
		setStep(items.length > 0 ? { ...step, items } : { name: 'ready' })
	}

	const confirm = async () => {
		if (step.name !== 'check') return
		const operations: Operations = {}
		for (const { kind, operation } of step.items) {
			operations[kind] = [...(operations[kind] ?? []), operation]
		}
		const { ok, data } = await save<{ errors?: string[] }>({
			fn: 'voice',
			operation: 'executeVoiceOperations',
			params: { operations },
		})
		if (!ok) return
		const errors = data?.errors ?? []
		if (errors.length > 0) setStep({ name: 'failed', message: errors.join('. ') })
		else {
			showToast(t('voice.saved', { count: step.items.length }))
			close()
		}
	}

	return (
		<Dialog label={t('voice.title')} onClose={close}>
			<div className="flex items-start justify-between gap-3">
				<h2 className="text-2xl leading-tight font-extrabold">
					{step.name === 'check' ? t('voice.check') : t('voice.title')}
				</h2>
				<button
					type="button"
					aria-label={t('actions.close')}
					className="-mt-2 -mr-2 grid size-12 place-items-center rounded-lg hover:bg-panel"
					onClick={close}
				>
					<Icon icon="icon-[ph--x-bold]" />
				</button>
			</div>

			{step.name === 'ready' && (
				<>
					<p className="mt-2 text-lg">{t('voice.help')}</p>
					<ul className="mt-3 space-y-2">
						{(['milk', 'sick', 'task'] as const).map((example) => (
							<li key={example} className="rounded-lg bg-panel px-4 py-3 font-bold">
								{t(`voice.examples.${example}`)}
							</li>
						))}
					</ul>
					<Button
						big
						icon="icon-[ph--microphone-fill]"
						className="mt-6 min-h-[72px] w-full text-xl"
						onClick={start}
					>
						{t('voice.start')}
					</Button>
				</>
			)}

			{step.name === 'opening' && (
				<p role="status" className="waiting py-12 text-center text-xl font-bold">
					{t('voice.opening')}
				</p>
			)}

			{step.name === 'recording' && (
				<div className="mt-4 text-center" role="status">
					<p className="big-number text-6xl">0:{String(seconds).padStart(2, '0')}</p>
					<p className="mt-2 text-lg font-bold">{t('voice.listening')}</p>
					<div aria-hidden className="mt-4 h-4 overflow-hidden rounded-full bg-panel">
						<div
							ref={levelBar}
							className="h-full origin-left scale-x-0 bg-primary transition-[scale] duration-75"
						/>
					</div>
					<p className="mt-2 text-muted">{t('voice.levelHelp')}</p>
					<Button
						big
						icon="icon-[ph--stop-fill]"
						className="mt-6 min-h-[72px] w-full text-xl"
						// The second tap of a double one would end it before a word is said.
						disabled={seconds < 1}
						onClick={stop}
					>
						{t('voice.stop')}
					</Button>
				</div>
			)}

			{step.name === 'thinking' && (
				<p role="status" className="waiting py-12 text-center text-xl font-bold">
					{t('voice.thinking')}
				</p>
			)}

			{step.name === 'failed' && (
				<div role="alert">
					<p className="mt-3 text-lg">{step.message}</p>
					<Button big icon="icon-[ph--microphone-fill]" className="mt-6 w-full" onClick={start}>
						{t('voice.again')}
					</Button>
				</div>
			)}

			{step.name === 'check' && (
				<>
					<p className="mt-3 rounded-lg bg-panel px-4 py-3">
						{t('voice.heard', { text: step.heard })}
					</p>
					<ul className="rows mt-2">
						{entriesOf(step.items, (uuid) => Boolean(numberOf(uuid))).map((entry) => (
							<EntryRow
								key={step.items.indexOf(entry.items[0])}
								{...describe(entry)}
								icon={iconOf(entry.items[0])}
								tags={entry.animals.map((uuid) => {
									const animal = animals?.find((other) => other.uuid === uuid)
									return {
										uuid,
										number: numberOf(uuid) ?? uuid,
										look: animal && howItIs(animal).look,
									}
								})}
								unknown={entry.items.some(isUnknown)}
								onRemove={() => remove(entry.items)}
								onRemoveOne={(uuid) => remove(ofAnimal(entry, uuid))}
							/>
						))}
					</ul>
					{step.items.some(isUnknown) && (
						<p className="mt-5 text-center font-bold text-bad">{t('voice.blocked')}</p>
					)}
					<div className="mt-5 flex flex-col gap-3">
						<Button big busy={saving} disabled={step.items.some(isUnknown)} onClick={confirm}>
							{t('voice.confirm')}
						</Button>
						<Button look="outline" big disabled={saving} onClick={start}>
							{t('voice.again')}
						</Button>
					</div>
				</>
			)}
		</Dialog>
	)
}
