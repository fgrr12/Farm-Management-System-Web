import clsx from 'clsx'
import dayjs from 'dayjs'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { showToast } from '@/store/useUi'

import { useAnimals, useSave } from '@/api/hooks'

import { SearchBox, useAnimalSearch } from '@/components/AnimalPicker'
import { EarTag } from '@/components/EarTag'
import { MoreFields, NumberField, TextField } from '@/components/fields'
import { Page, SaveButton } from '@/components/Page'
import { useHowItIs } from '@/components/StatusText'
import { CheckBox, Choice, chipClass, Loaded } from '@/components/ui'

import { ageOf, isOnFarm, parseDecimal, today } from '@/lib/format'
import { HEALTH_ICONS } from '@/lib/health'
import type { Animal } from '@/types'

const GROUPS = {
	all: () => true,
	females: ({ gender }: Animal) => gender === 'Female',
	males: ({ gender }: Animal) => gender === 'Male',
	calves: ({ birthDate }: Animal) => !!birthDate && dayjs().diff(birthDate, 'month') < 12,
}

const Herd = ({
	animals,
	chosen,
	setChosen,
}: {
	animals: Animal[]
	chosen: Set<string>
	setChosen: (chosen: Set<string>) => void
}) => {
	const { t } = useTranslation()
	const { text, setText, found, breedOf } = useAnimalSearch(animals)
	const howItIs = useHowItIs()

	const toggle = (uuid: string, on: boolean) => {
		const next = new Set(chosen)
		if (on) next.add(uuid)
		else next.delete(uuid)
		setChosen(next)
	}

	return (
		<fieldset>
			<legend className="mb-2 text-xl font-extrabold">{t('round.which')}</legend>
			<div className="mb-3 flex flex-wrap gap-2">
				{(Object.keys(GROUPS) as (keyof typeof GROUPS)[])
					.filter((group) => animals.some(GROUPS[group]))
					.map((group) => (
						<button
							key={group}
							type="button"
							className={clsx(chipClass(), 'px-4')}
							onClick={() =>
								setChosen(new Set(animals.filter(GROUPS[group]).map(({ uuid }) => uuid)))
							}
						>
							{t(`round.groups.${group}`)}
						</button>
					))}
				{chosen.size > 0 && (
					<button
						type="button"
						className="min-h-12 rounded-lg px-4 font-bold underline underline-offset-4 hover:bg-panel"
						onClick={() => setChosen(new Set())}
					>
						{t('round.none')}
					</button>
				)}
			</div>
			<SearchBox value={text} onChange={setText} />
			<ul className="rows rows-long mt-2">
				{found.map((animal) => (
					<li key={animal.uuid} className="flex min-h-[74px]">
						<CheckBox
							checked={chosen.has(animal.uuid)}
							onChange={(on) => toggle(animal.uuid, on)}
							label={t('animal.title', { number: animal.animalId })}
						>
							<EarTag number={animal.animalId} look={howItIs(animal).look} />
							<span className="flex-1">
								<span className="block font-bold">
									{[breedOf(animal), t(`gender.${animal.gender}`)].filter(Boolean).join(' · ')}
								</span>
								<span className="block text-[0.94rem] text-muted">
									{[
										animal.birthDate && ageOf(animal.birthDate),
										howItIs(animal).look && howItIs(animal).words,
									]
										.filter(Boolean)
										.join(' · ')}
								</span>
							</span>
						</CheckBox>
					</li>
				))}
			</ul>
		</fieldset>
	)
}

export default function HealthRoundPage() {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const { save, saving } = useSave()
	const animals = useAnimals()

	const [type, setType] = useState<'Vaccination' | 'Deworming'>('Vaccination')
	const [medication, setMedication] = useState('')
	const [date, setDate] = useState(today)
	const [withdrawal, setWithdrawal] = useState('')
	const [meatWithdrawal, setMeatWithdrawal] = useState('')
	const [batchNumber, setBatchNumber] = useState('')
	const [chosen, setChosen] = useState(new Set<string>())
	const [checked, setChecked] = useState(false)

	// Bulls give no milk; until someone is chosen, ask.
	const someFemale =
		chosen.size === 0 ||
		!!animals.data?.some(({ uuid, gender }) => gender === 'Female' && chosen.has(uuid))
	const withdrawalDays = someFemale ? parseDecimal(withdrawal) : null
	const meatWithdrawalDays = parseDecimal(meatWithdrawal)
	const badDays = Number.isNaN(withdrawalDays)
	const badMeatDays = Number.isNaN(meatWithdrawalDays)

	const submit = async () => {
		setChecked(true)
		if (!medication.trim() || badDays || badMeatDays) {
			window.scrollTo({ top: 0, behavior: 'smooth' })
			return
		}
		if (chosen.size === 0) {
			showToast(t('round.chooseSome'), 'bad')
			return
		}
		const { ok } = await save(
			{
				fn: 'health',
				operation: 'createHealthRound',
				params: {
					animalUuids: [...chosen],
					record: {
						type,
						date,
						medication: medication.trim(),
						reason: medication.trim(),
						notes: '',
						reviewedBy: '',
						batchNumber: batchNumber.trim(),
						withdrawalDays,
						meatWithdrawalDays,
						status: true,
					},
				},
			},
			t('round.saved', { count: chosen.size })
		)
		if (ok) navigate(AppRoutes.TODAY)
	}

	return (
		<Page
			title={t('round.title')}
			subtitle={t('round.help')}
			back={AppRoutes.TODAY}
			onSubmit={submit}
			footer={
				<>
					<p className="font-bold" aria-live="polite">
						{t('round.count', { count: chosen.size })}
					</p>
					<SaveButton busy={saving}>{t(`round.save.${type}`)}</SaveButton>
				</>
			}
		>
			<div className="space-y-6">
				<Choice
					hideLabel
					label={t('health.what')}
					name="type"
					value={type}
					onChange={setType}
					options={(['Vaccination', 'Deworming'] as const).map((value) => ({
						value,
						label: t(`healthType.${value}`),
						icon: HEALTH_ICONS[value],
					}))}
				/>
				<TextField
					label={t(`health.product.${type}`)}
					value={medication}
					onChange={(event) => setMedication(event.target.value)}
					maxLength={100}
					error={checked && !medication.trim() ? 'errors.required' : undefined}
				/>
				{someFemale && (
					<NumberField
						label={t('health.withdrawal')}
						hint={t('health.withdrawalHint')}
						unit={t('health.daysUnit')}
						optional
						value={withdrawal}
						onChange={(event) => setWithdrawal(event.target.value)}
						error={badDays ? 'errors.number' : undefined}
					/>
				)}
				<NumberField
					label={t('health.meatWithdrawal')}
					hint={t('health.meatWithdrawalHint')}
					unit={t('health.daysUnit')}
					optional
					value={meatWithdrawal}
					onChange={(event) => setMeatWithdrawal(event.target.value)}
					error={badMeatDays ? 'errors.number' : undefined}
				/>
				<TextField
					type="date"
					label={t('health.when')}
					max={today()}
					value={date}
					onChange={(event) => event.target.value && setDate(event.target.value)}
				/>
				<MoreFields title={t('form.more')}>
					<TextField
						label={t('health.batch')}
						value={batchNumber}
						onChange={(event) => setBatchNumber(event.target.value)}
						maxLength={100}
					/>
				</MoreFields>
				<Loaded query={animals}>
					{(all) => <Herd animals={all.filter(isOnFarm)} chosen={chosen} setChosen={setChosen} />}
				</Loaded>
			</div>
		</Page>
	)
}
