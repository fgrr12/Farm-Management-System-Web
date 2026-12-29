import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { showToast, useUi } from '@/store/useUi'

import { call, errorMessage } from '@/api/client'
import { useAnimals, useFarm, useSave } from '@/api/hooks'

import { capitalize, formatNumber, friendlyDate, weightUnit } from '@/lib/format'
import { timesPerDayText } from '@/lib/health'
import { Dialog } from './Dialog'
import { Button, Icon } from './ui'

const MAX_SECONDS = 60
const KINDS = ['production', 'health', 'animals', 'tasks', 'calendar', 'relations'] as const
type Kind = (typeof KINDS)[number]

interface Operation {
	operation: string
	animalUuid?: string | null
	data: Record<string, any>
}
type Operations = Partial<Record<Kind, Operation[]>>

interface Item {
	kind: Kind
	operation: Operation
}

interface Understood {
	success: boolean
	transcription?: string
	data?: Operations
}

type Step =
	| { name: 'ready' | 'recording' | 'thinking' }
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

/** Say it, read back what was understood, take out what is wrong, save. Nothing is saved unseen. */
export default function VoiceDialog() {
	const { t } = useTranslation()
	const { save, saving } = useSave()
	const animals = useAnimals().data
	const farm = useFarm().data
	const unit = farm?.farm.liquidUnit ?? 'L'
	const [step, setStep] = useState<Step>({ name: 'ready' })
	const [seconds, setSeconds] = useState(0)
	const recorder = useRef<MediaRecorder | null>(null)
	const closed = useRef(false)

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
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
			const { mimeType, audioFormat } = formatOf()
			const chunks: Blob[] = []
			const next = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24_000 })
			next.ondataavailable = ({ data }) => chunks.push(data)
			next.onstop = () => {
				for (const track of stream.getTracks()) track.stop()
				if (!closed.current) understand(new Blob(chunks, { type: mimeType }), audioFormat)
			}
			recorder.current = next
			next.start()
			setSeconds(0)
			setStep({ name: 'recording' })
		} catch {
			setStep({ name: 'failed', message: t('voice.noMicrophone') })
		}
	}

	/** The tag number; undefined when what was heard is no animal of this farm. */
	const numberOf = (uuid?: string | null) =>
		animals?.find((animal) => animal.uuid === uuid)?.animalId ??
		// One added in this same message has no number of its own yet.
		uuid?.match(/^generated-uuid-(.+)/)?.[1]

	/** One that was not found is shown the way it was said. */
	const nameOf = (uuid?: string | null) => numberOf(uuid) ?? uuid ?? '?'

	const isUnknown = ({ kind, operation: { operation, animalUuid, data } }: Item): boolean => {
		if (kind === 'production' || kind === 'health') return !numberOf(animalUuid)
		if (kind === 'animals') return !(operation === 'create' ? data.animalId : numberOf(animalUuid))
		return kind === 'relations' && !(parentOf(data) && numberOf(data.childAnimalUuid))
	}

	const parentOf = (data: Operation['data']) =>
		numberOf(data.parentAnimalUuid) ?? data.parentName ?? data.parentAnimalId

	/** What will be written about an animal, one thing after another. */
	const facts = (data: Operation['data']) => {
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
				t(`status.${data.healthStatus as 'sick'}`),
			data.soldDate && `${t('status.sold')}: ${friendlyDate(data.soldDate)}`,
			data.deathDate && `${t('status.dead')}: ${friendlyDate(data.deathDate)}`,
		]
	}

	const describe = ({ kind, operation: { operation, animalUuid, data } }: Item): string => {
		switch (kind) {
			case 'production':
				return [
					`${nameOf(animalUuid)}: ${formatNumber(data.quantity)} ${unit}`,
					data.session && t(`session.${data.session as 'morning'}`),
					data.date && friendlyDate(data.date),
				]
					.filter(Boolean)
					.join(' · ')
			case 'health':
				return [
					nameOf(animalUuid),
					data.type && t(`healthType.${data.type as 'Checkup'}`),
					...new Set([data.reason, data.medication]),
					data.dosage,
					data.days && timesPerDayText(data.timesPerDay ?? 1),
					data.days && t('health.daysText', { count: data.days }),
					data.withdrawalDays && t('voice.noMilkSale', { count: data.withdrawalDays }),
					data.date && friendlyDate(data.date),
				]
					.filter(Boolean)
					.join(' · ')
			case 'animals':
				return [
					operation === 'create'
						? t('voice.newAnimal', { number: data.animalId ?? '?' })
						: t('voice.changeAnimal', { number: nameOf(animalUuid) }),
					...facts(data),
				]
					.filter(Boolean)
					.join(' · ')
			case 'relations': {
				const names = {
					parent: parentOf(data) ?? '?',
					child: nameOf(data.childAnimalUuid),
				}
				// The same the backend goes by: what the parent is, or else what was said.
				const parent = animals?.find(({ uuid }) => uuid === data.parentAnimalUuid)
				const isMother = parent ? parent.gender === 'Female' : data.relationType === 'Mother'
				return t(isMother ? 'voice.motherOf' : 'voice.fatherOf', names)
			}
			default: {
				const date = data.dueDate ?? data.date
				return [data.title, date && friendlyDate(date.slice(0, 10)), data.time]
					.filter(Boolean)
					.join(' · ')
			}
		}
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

			{step.name === 'recording' && (
				<div className="mt-4 text-center" role="status">
					<p className="big-number text-6xl">0:{String(seconds).padStart(2, '0')}</p>
					<p className="mt-2 text-lg font-bold">{t('voice.listening')}</p>
					<Button
						big
						icon="icon-[ph--stop-fill]"
						className="mt-6 min-h-[72px] w-full text-xl"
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
					<p className="mt-2 text-muted">{t('voice.heard', { text: step.heard })}</p>
					<ul className="rows mt-3">
						{step.items.map((item, index) => (
							<li key={`${item.kind}-${index}`} className="flex min-h-16 items-center gap-3">
								<span className="min-w-0 flex-1 py-2">
									<span className="block text-[0.94rem] text-muted">
										{t(`voice.kinds.${item.kind}`)}
									</span>
									<span className="block text-lg leading-tight font-bold">
										{capitalize(describe(item))}
									</span>
									{isUnknown(item) && (
										<span className="block font-bold text-bad">{t('voice.unknownAnimal')}</span>
									)}
								</span>
								<button
									type="button"
									aria-label={`${t('voice.remove')}: ${describe(item)}`}
									className="min-h-12 rounded-lg px-2 font-bold text-bad underline underline-offset-4 hover:bg-panel"
									onClick={() => {
										const items = step.items.filter((_, other) => other !== index)
										setStep(items.length > 0 ? { ...step, items } : { name: 'ready' })
									}}
								>
									{t('actions.remove')}
								</button>
							</li>
						))}
					</ul>
					<div className="mt-6 flex flex-col gap-3">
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
