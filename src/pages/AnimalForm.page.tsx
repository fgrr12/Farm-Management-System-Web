import { zodResolver } from '@hookform/resolvers/zod'
import { type ChangeEvent, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { generatePath, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'

import { AppRoutes } from '@/config/routes'

import { showToast } from '@/store/useUi'

import { keepAnimal, useAnimal, useAnimals, useFarm, useSave } from '@/api/hooks'

import { MoreFields, NumberField, SelectField, TextField } from '@/components/fields'
import { LoadedPage, Page, SaveButton } from '@/components/Page'
import { Button, Choice, Icon } from '@/components/ui'

import {
	isOnFarm,
	mostCommonBreed,
	parseOfficialId,
	sameOfficialId,
	today,
	toInput,
	weightUnit,
} from '@/lib/format'
import { photoUrl, shrinkPhoto } from '@/lib/photo'
import { decimal, required, text } from '@/lib/schema'
import type { AnimalDetails, FarmData } from '@/types'

const NEW = 'new'
const COW_GESTATION_DAYS = 283

const schema = z
	.object({
		animalId: required(50),
		officialId: z.string().transform((value, context) => {
			const number = parseOfficialId(value)
			if (number !== null) return number
			context.addIssue({ code: 'custom', message: 'errors.officialId' })
			return z.NEVER
		}),
		gender: z.enum(['Male', 'Female'], 'errors.choose'),
		speciesUuid: text(),
		newSpecies: text(),
		breedUuid: text(),
		newBreed: text(),
		birthDate: text(),
		purchaseDate: text(),
		color: text(),
		origin: text(200),
		weight: decimal(10_000),
		earlierBirths: decimal(10_000).refine(
			(value) => Number.isInteger(value ?? 0) && (value ?? 0) <= 30,
			'errors.births'
		),
	})
	.superRefine((data, context) => {
		const need = (path: 'newSpecies' | 'newBreed' | 'breedUuid') =>
			context.addIssue({ code: 'custom', message: 'errors.required', path: [path] })
		if (data.speciesUuid === NEW && !data.newSpecies) need('newSpecies')
		if (!data.breedUuid && data.speciesUuid !== NEW) need('breedUuid')
		if ((data.breedUuid === NEW || data.speciesUuid === NEW) && !data.newBreed) need('newBreed')
		for (const path of ['birthDate', 'purchaseDate'] as const) {
			if (data[path] > today()) {
				context.addIssue({ code: 'custom', message: 'errors.future', path: [path] })
			}
		}
	})

const Form = ({ animal, farmData }: { animal?: AnimalDetails; farmData: FarmData }) => {
	// Coming from a birth: whose calf it is, and when.
	const [params] = useSearchParams()
	const { t } = useTranslation()
	const navigate = useNavigate()
	const { save, saveNow, saving } = useSave()
	const animals = useAnimals().data ?? []
	const { species, breeds, farm } = farmData
	const [picture, setPicture] = useState(animal?.picture ?? '')
	const [readingPhoto, setReadingPhoto] = useState(false)

	// Most herds are one species and nearly one breed: start from the most common one.
	const mother = animal ? undefined : animals.find(({ uuid }) => uuid === params.get('mother'))
	const usual = mother?.breedUuid ? mother : mostCommonBreed(animals.filter(isOnFarm))
	const firstSpecies = animal?.speciesUuid ?? usual?.speciesUuid ?? species[0]?.uuid ?? NEW

	const start = {
		animalId: animal?.animalId ?? '',
		officialId: animal?.officialId ?? '',
		gender: animal?.gender ?? ('Female' as const),
		speciesUuid: firstSpecies,
		newSpecies: species.length === 0 ? t('animal.cattle') : '',
		breedUuid: animal?.breedUuid ?? usual?.breedUuid ?? '',
		newBreed: '',
		birthDate: animal?.birthDate?.slice(0, 10) ?? params.get('birthDate') ?? '',
		purchaseDate: animal?.purchaseDate?.slice(0, 10) ?? '',
		color: animal?.color ?? '',
		origin: animal?.origin ?? (mother ? t('animal.bornHere') : ''),
		// Stored as 0 when nobody knows it.
		weight: toInput(animal?.weight || null),
		earlierBirths: toInput(animal?.earlierBirths),
	}
	const {
		register,
		handleSubmit,
		watch,
		setValue,
		setError,
		formState: { errors },
	} = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
		resolver: zodResolver(schema),
		defaultValues: start,
	})
	const speciesUuid = watch('speciesUuid')
	const breedUuid = watch('breedUuid')
	const ownBreeds = breeds.filter((breed) => breed.speciesUuid === speciesUuid)
	const typesBreed = speciesUuid === NEW || breedUuid === NEW

	const choosePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0]
		event.target.value = ''
		if (!file) return
		setReadingPhoto(true)
		try {
			setPicture(await shrinkPhoto(file))
		} catch {
			showToast(t('errors.photo'), 'bad')
		} finally {
			setReadingPhoto(false)
		}
	}

	const submit = handleSubmit(async ({ newSpecies, newBreed, weight, ...values }) => {
		const repeated = animals.some(
			(other) =>
				other.uuid !== animal?.uuid && isOnFarm(other) && other.animalId === values.animalId
		)
		if (repeated) {
			setError('animalId', { message: 'errors.repeatedNumber' }, { shouldFocus: true })
			return
		}
		// Not even that of one that is gone: an official number is for life.
		if (
			animals.some(
				(other) =>
					other.uuid !== animal?.uuid && sameOfficialId(other.officialId, values.officialId)
			)
		) {
			setError('officialId', { message: 'errors.repeatedOfficialId' }, { shouldFocus: true })
			return
		}
		if ((values.speciesUuid === NEW || typesBreed) && !navigator.onLine) {
			showToast(t('errors.breedNeedsSignal'), 'bad')
			return
		}

		if (values.speciesUuid === NEW) {
			const data = await saveNow<{ uuid: string }>({
				fn: 'species',
				operation: 'upsertSpecies',
				params: { species: { name: newSpecies } },
			})
			if (!data) return
			values.speciesUuid = data.uuid
			setValue('speciesUuid', data.uuid)
			values.breedUuid = NEW
			setValue('breedUuid', NEW)
		}
		if (values.breedUuid === NEW) {
			const data = await saveNow<{ uuid: string }>({
				fn: 'breeds',
				operation: 'upsertBreed',
				params: {
					breed: {
						name: newBreed,
						speciesUuid: values.speciesUuid,
						gestationPeriod: COW_GESTATION_DAYS,
					},
				},
			})
			if (!data) return
			values.breedUuid = data.uuid
		}

		const typed = { ...values, weight: weight ?? 0, picture }
		const before = {
			...start,
			weight: animal?.weight ?? 0,
			earlierBirths: animal?.earlierBirths ?? null,
			picture: animal?.picture ?? '',
		}
		const changes = animal
			? {
					uuid: animal.uuid,
					// Only what was changed: the rest may be newer on the farm than on this phone.
					...Object.fromEntries(
						Object.entries(typed).filter(([key, value]) => value !== before[key as 'color'])
					),
				}
			: {
					// The phone gives it its uuid, so it can be opened and written about without signal.
					uuid: crypto.randomUUID() as string,
					...typed,
					healthStatus: 'healthy' as const,
					...(mother && { motherUuid: mother.uuid }),
				}
		const { ok, queued } = await save(
			{
				fn: 'animals',
				operation: 'upsertAnimal',
				params: { animal: animal ? changes : { ...changes, isNew: true } },
			},
			t(animal ? 'form.saved' : 'animals.added', { number: values.animalId })
		)
		if (!ok) return
		if (queued) keepAnimal(changes)
		navigate(generatePath(AppRoutes.ANIMAL, { animalUuid: changes.uuid }), { replace: true })
	})

	return (
		<Page
			title={animal ? t('animal.editTitle', { number: animal.animalId }) : t('animals.add')}
			subtitle={mother && t('animal.calfOf', { number: mother.animalId })}
			back={
				animal || mother
					? generatePath(AppRoutes.ANIMAL, { animalUuid: (animal ?? mother)!.uuid })
					: AppRoutes.ANIMALS
			}
			onSubmit={submit}
			footer={
				<SaveButton busy={saving || readingPhoto}>
					{animal ? t('form.save') : t('animals.save')}
				</SaveButton>
			}
		>
			<div className="space-y-6">
				<TextField
					label={t('animal.fields.number')}
					className="!h-[76px] !text-4xl !font-extrabold"
					autoComplete="off"
					autoFocus={!animal}
					error={errors.animalId?.message}
					{...register('animalId')}
				/>
				<Choice
					label={t('animal.fields.gender')}
					name="gender"
					value={watch('gender')}
					onChange={(value) => setValue('gender', value)}
					options={[
						{ value: 'Female', label: t('gender.Female'), icon: 'icon-[ph--gender-female-bold]' },
						{ value: 'Male', label: t('gender.Male'), icon: 'icon-[ph--gender-male-bold]' },
					]}
				/>
				{species.length > 1 && (
					<SelectField label={t('animal.fields.species')} {...register('speciesUuid')}>
						{species.map(({ uuid, name }) => (
							<option key={uuid} value={uuid}>
								{name}
							</option>
						))}
						<option value={NEW}>{t('animal.otherSpecies')}</option>
					</SelectField>
				)}
				{speciesUuid === NEW && (
					<TextField
						label={t('animal.fields.newSpecies')}
						error={errors.newSpecies?.message}
						{...register('newSpecies')}
					/>
				)}
				{speciesUuid !== NEW && (
					<SelectField
						label={t('animal.fields.breed')}
						error={errors.breedUuid?.message}
						{...register('breedUuid')}
					>
						<option value="">{t('form.choose')}</option>
						{ownBreeds.map(({ uuid, name }) => (
							<option key={uuid} value={uuid}>
								{name}
							</option>
						))}
						<option value={NEW}>{t('animal.otherBreed')}</option>
					</SelectField>
				)}
				{typesBreed && (
					<TextField
						label={t('animal.fields.newBreed')}
						hint={t('animal.breedHint')}
						error={errors.newBreed?.message}
						{...register('newBreed')}
					/>
				)}
				<TextField
					type="date"
					max={today()}
					label={t('animal.fields.birthDate')}
					hint={t('animal.birthHint')}
					optional
					error={errors.birthDate?.message}
					{...register('birthDate')}
				/>

				<div>
					<p className="mb-1.5 font-bold">
						{t('animal.fields.photo')}{' '}
						<span className="font-medium text-muted">({t('form.optional')})</span>
					</p>
					{picture && (
						<img
							src={photoUrl(picture)}
							alt=""
							className="mb-3 max-h-64 w-full rounded-control bg-panel object-contain"
						/>
					)}
					<div className="flex gap-3">
						<label className="flex min-h-[54px] flex-1 items-center justify-center gap-2.5 rounded-control border-[2.5px] border-edge px-4 font-bold hover:bg-panel has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-edge">
							<input type="file" accept="image/*" className="sr-only" onChange={choosePhoto} />
							<Icon icon="icon-[ph--camera-bold]" />
							{readingPhoto
								? t('actions.loading')
								: picture
									? t('animal.changePhoto')
									: t('animal.addPhoto')}
						</label>
						{picture && (
							<Button look="danger" onClick={() => setPicture('')}>
								{t('actions.remove')}
							</Button>
						)}
					</div>
				</div>

				<MoreFields
					title={t('form.more')}
					open={
						!!animal ||
						!!errors.weight ||
						!!errors.earlierBirths ||
						!!errors.purchaseDate ||
						!!errors.officialId
					}
				>
					<TextField
						label={t('animal.fields.officialId')}
						hint={t('animal.officialIdHint')}
						optional
						inputMode="numeric"
						autoComplete="off"
						error={errors.officialId?.message}
						{...register('officialId')}
					/>
					<NumberField
						label={t('animal.fields.weight')}
						unit={weightUnit(farm)}
						optional
						error={errors.weight?.message}
						{...register('weight')}
					/>
					{watch('gender') === 'Female' && (
						<NumberField
							label={t('animal.fields.earlierBirths')}
							hint={t('animal.earlierBirthsHint')}
							optional
							error={errors.earlierBirths?.message}
							{...register('earlierBirths')}
						/>
					)}
					<TextField label={t('animal.fields.color')} optional {...register('color')} />
					<TextField
						label={t('animal.fields.origin')}
						hint={t('animal.originHint')}
						optional
						{...register('origin')}
					/>
					<TextField
						type="date"
						max={today()}
						label={t('animal.fields.purchaseDate')}
						optional
						error={errors.purchaseDate?.message}
						{...register('purchaseDate')}
					/>
				</MoreFields>
			</div>
		</Page>
	)
}

export default function AnimalFormPage() {
	const { t } = useTranslation()
	const { animalUuid } = useParams()
	const animal = useAnimal(animalUuid)
	const animals = useAnimals()
	const title = animalUuid ? t('animal.edit') : t('animals.add')

	return (
		<LoadedPage title={title} back={AppRoutes.ANIMALS} query={useFarm()}>
			{(farmData) => (
				<LoadedPage title={title} back={AppRoutes.ANIMALS} query={animals}>
					{() =>
						animalUuid ? (
							<LoadedPage title={title} back={AppRoutes.ANIMALS} query={animal}>
								{(data) => <Form animal={data} farmData={farmData} />}
							</LoadedPage>
						) : (
							<Form farmData={farmData} />
						)
					}
				</LoadedPage>
			)}
		</LoadedPage>
	)
}
