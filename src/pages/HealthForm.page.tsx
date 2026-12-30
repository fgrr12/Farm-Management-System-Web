import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { generatePath, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'

import { AppRoutes } from '@/config/routes'

import { ask } from '@/store/useUi'

import { useAnimal, useFarm, useSave } from '@/api/hooks'

import { EarTag } from '@/components/EarTag'
import { AreaField, MoreFields, NumberField, SelectField, TextField } from '@/components/fields'
import { LoadedPage, Page, SaveButton, useGoBack } from '@/components/Page'
import { useHowItIs, useStatusText } from '@/components/StatusText'
import { Button, Choice } from '@/components/ui'

import { friendlyDate, today, toInput, weightUnit } from '@/lib/format'
import {
	FEMALE_ONLY,
	HEALTH_ICONS,
	REPORTED_STATUSES,
	suggestedStatus,
	timesPerDayText,
	WITH_PRODUCT,
} from '@/lib/health'
import { decimal, required, text } from '@/lib/schema'
import { type AnimalDetails, HEALTH_TYPES, type HealthRecord, type HealthRecordType } from '@/types'

const TIMES_PER_DAY = [1, 2, 3]

const schema = z
	.object({
		type: z.enum(HEALTH_TYPES, 'errors.choose'),
		/** Came from "Animal enfermo": what is wrong comes first and is a must. */
		sick: z.boolean(),
		healthStatus: z.enum(REPORTED_STATUSES),
		reason: text(100),
		date: required(),
		medication: text(),
		dosage: text(),
		/** Empty when it was given only once. */
		timesPerDay: text(),
		days: decimal(365),
		withdrawalDays: decimal(365),
		meatWithdrawalDays: decimal(365),
		weight: decimal(10_000),
		temperature: decimal(115),
		notes: text(500),
		reviewedBy: text(),
		batchNumber: text(),
		manufacturer: text(),
	})
	.superRefine((data, context) => {
		const need = (path: 'reason' | 'medication' | 'days') =>
			context.addIssue({ code: 'custom', message: 'errors.required', path: [path] })
		if (WITH_PRODUCT.includes(data.type) && !data.medication) need('medication')
		if (data.type === 'Medication' && data.timesPerDay && !data.days) need('days')
		if ((data.sick || data.type === 'Checkup' || data.type === 'Surgery') && !data.reason) {
			need('reason')
		}
		if (data.date > today()) {
			context.addIssue({ code: 'custom', message: 'errors.future', path: ['date'] })
		}
	})

const Form = ({ animal, record }: { animal: AnimalDetails; record?: HealthRecord }) => {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const goBack = useGoBack(generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid }))
	const statusText = useStatusText()
	const { look, words } = useHowItIs()(animal)
	const [params] = useSearchParams()
	const farm = useFarm().data?.farm
	const { save, saving } = useSave()
	const back = generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })

	const asked = params.get('type') as HealthRecordType
	const sick = !record && params.get('status') === 'sick'
	const firstType = record?.type ?? (HEALTH_TYPES.includes(asked) ? asked : undefined)

	const {
		register,
		handleSubmit,
		watch,
		setValue,
		clearErrors,
		formState: { errors, dirtyFields },
	} = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
		resolver: zodResolver(schema),
		defaultValues: {
			type: firstType,
			sick,
			healthStatus: sick ? 'sick' : suggestedStatus(firstType ?? 'Checkup', animal.healthStatus),
			reason: record?.reason ?? '',
			date: record?.date.slice(0, 10) ?? today(),
			medication: record?.medication ?? '',
			dosage: record?.dosage ?? '',
			timesPerDay: record?.days ? String(record.timesPerDay ?? 1) : '',
			days: toInput(record?.days),
			withdrawalDays: toInput(record?.withdrawalDays),
			meatWithdrawalDays: toInput(record?.meatWithdrawalDays),
			weight: toInput(record?.weight),
			temperature: toInput(record?.temperature),
			notes: record?.notes ?? '',
			reviewedBy: record?.reviewedBy ?? '',
			batchNumber: record?.batchNumber ?? '',
			manufacturer: record?.manufacturer ?? '',
		},
	})
	const type = watch('type')
	const givesProduct = type && WITH_PRODUCT.includes(type)
	const asksReason = type === 'Checkup' || type === 'Surgery' || type === 'Medication'

	const submit = handleSubmit(async ({ healthStatus, days, timesPerDay, sick: _, ...values }) => {
		const { ok } = await save(
			{
				fn: 'health',
				operation: 'upsertHealthRecord',
				params: {
					// The person who saw the animal says how it is. Correcting an old note changes nothing.
					...(!record && { healthStatus }),
					healthRecord: {
						...(record && { uuid: record.uuid }),
						...values,
						animalUuid: animal.uuid,
						reason: values.reason || values.medication || t(`healthType.${values.type}`),
						timesPerDay: timesPerDay ? Number(timesPerDay) : null,
						days: timesPerDay ? days : null,
					},
				},
			},
			t('health.saved', { number: animal.animalId })
		)
		if (!ok) return
		if (!record && values.type === 'Birth') {
			const calf = await ask({
				title: t('health.addCalfQuestion'),
				message: t('health.addCalfMessage', { number: animal.animalId }),
				accept: t('health.addCalf'),
				refuse: t('health.noCalf'),
			})
			if (calf) {
				const from = new URLSearchParams({ mother: animal.uuid, birthDate: values.date })
				navigate(`${AppRoutes.ADD_ANIMAL}?${from}`, { replace: true })
				return
			}
		}
		if (record) goBack()
		else navigate(back, { replace: true })
	})

	const remove = async () => {
		const sure = await ask({
			title: t('health.deleteQuestion'),
			accept: t('actions.delete'),
			danger: true,
		})
		if (!sure || !record) return
		const { ok } = await save(
			{
				fn: 'health',
				operation: 'updateHealthRecordStatus',
				params: { healthRecordUuid: record.uuid },
			},
			t('form.deleted')
		)
		if (ok) goBack()
	}

	const reasonField = (
		<TextField
			label={t(type === 'Surgery' ? 'health.whatSurgery' : 'health.whatHappens')}
			hint={t('health.reasonHint')}
			optional={type === 'Medication' && !sick}
			error={errors.reason?.message}
			{...register('reason')}
		/>
	)
	const statusField = (
		<Choice
			label={t(sick ? 'sick.howBad' : 'health.howIsIt')}
			name="healthStatus"
			value={watch('healthStatus')}
			onChange={(value) => setValue('healthStatus', value, { shouldDirty: true })}
			options={REPORTED_STATUSES.filter(
				(value) => !sick || value === 'sick' || value === 'critical'
			).map((value) => ({
				value,
				label: statusText({
					healthStatus: value,
					gender: animal.gender,
					soldDate: null,
					deathDate: null,
				}),
			}))}
		/>
	)

	return (
		<Page
			title={sick ? t('sick.title') : record ? t('health.edit') : t('health.title')}
			back={back}
			onSubmit={submit}
			footer={<SaveButton busy={saving}>{t('form.save')}</SaveButton>}
		>
			<div className="space-y-6">
				<div className="flex items-center gap-4">
					<EarTag number={animal.animalId} size={84} look={look} />
					{!(sick && animal.healthStatus === 'healthy') && (
						<p className="text-lg font-bold">{words}</p>
					)}
				</div>

				{sick && (
					<>
						{reasonField}
						{statusField}
					</>
				)}

				<Choice
					label={t(sick ? 'sick.gaveSomething' : 'health.what')}
					name="type"
					error={errors.type && t('errors.choose')}
					value={type}
					onChange={(value) => {
						setValue('type', value)
						clearErrors()
						if (!dirtyFields.healthStatus && !sick) {
							setValue('healthStatus', suggestedStatus(value, animal.healthStatus))
						}
					}}
					options={
						sick
							? [
									{ value: 'Checkup', label: t('sick.gaveNothing') },
									{
										value: 'Medication',
										label: t('sick.gaveMedicine'),
										icon: HEALTH_ICONS.Medication,
									},
								]
							: HEALTH_TYPES.filter(
									(option) =>
										(animal.gender === 'Female' && option !== 'Castration') ||
										(animal.gender === 'Male' && !FEMALE_ONLY.includes(option))
								).map((value) => ({
									value,
									label: t(`healthType.${value}`),
									icon: HEALTH_ICONS[value],
								}))
					}
				/>

				{type && (
					<>
						{asksReason && !sick && reasonField}
						{givesProduct && (
							<TextField
								label={t(`health.product.${type as 'Medication'}`)}
								error={errors.medication?.message}
								{...register('medication')}
							/>
						)}
						{type === 'Medication' && (
							<>
								<TextField
									label={t('health.dosage')}
									hint={t('health.dosageHint')}
									optional
									{...register('dosage')}
								/>
								<SelectField label={t('health.frequency')} {...register('timesPerDay')}>
									<option value="">{t('health.onlyOnce')}</option>
									{[...new Set([...TIMES_PER_DAY, record?.timesPerDay ?? 1])].map((times) => (
										<option key={times} value={times}>
											{timesPerDayText(times)}
										</option>
									))}
								</SelectField>
								{watch('timesPerDay') && (
									<NumberField
										label={t('health.days')}
										unit={t('health.daysUnit')}
										error={errors.days?.message}
										{...register('days')}
									/>
								)}
							</>
						)}
						{givesProduct && animal.gender === 'Female' && (
							<NumberField
								label={t('health.withdrawal')}
								hint={t('health.withdrawalHint')}
								unit={t('health.daysUnit')}
								optional
								error={errors.withdrawalDays?.message}
								{...register('withdrawalDays')}
							/>
						)}
						{givesProduct && (
							<NumberField
								label={t('health.meatWithdrawal')}
								hint={t('health.meatWithdrawalHint')}
								unit={t('health.daysUnit')}
								optional
								error={errors.meatWithdrawalDays?.message}
								{...register('meatWithdrawalDays')}
							/>
						)}
						<TextField
							type="date"
							max={today()}
							label={t(type === 'Pregnancy' ? 'health.pregnantSince' : 'health.when')}
							hint={type === 'Pregnancy' ? t('health.pregnancyHint') : undefined}
							error={errors.date?.message}
							{...register('date')}
						/>
						{!record && !sick && statusField}

						<MoreFields
							title={t('form.more')}
							open={!!record || !!errors.weight || !!errors.temperature}
						>
							<div className="grid grid-cols-2 gap-3">
								<NumberField
									label={t('health.temperature')}
									unit={farm?.temperatureUnit}
									error={errors.temperature?.message}
									{...register('temperature')}
								/>
								<NumberField
									label={t('animal.fields.weight')}
									unit={weightUnit(farm)}
									error={errors.weight?.message}
									{...register('weight')}
								/>
							</div>
							{givesProduct && (
								<div className="grid grid-cols-2 gap-3">
									<TextField label={t('health.batch')} {...register('batchNumber')} />
									<TextField label={t('health.maker')} {...register('manufacturer')} />
								</div>
							)}
							<TextField label={t('health.reviewedBy')} {...register('reviewedBy')} />
							<AreaField
								label={t('form.notes')}
								error={errors.notes?.message}
								{...register('notes')}
							/>
						</MoreFields>

						{record?.withdrawalEndDate && record.withdrawalEndDate >= today() && (
							<p className="font-bold text-bad">
								{t('today.noMilkUntil', { date: friendlyDate(record.withdrawalEndDate) })}
							</p>
						)}
						{record?.meatWithdrawalEndDate && record.meatWithdrawalEndDate >= today() && (
							<p className="font-bold text-bad">
								{t('animal.noMeatUntil', { date: friendlyDate(record.meatWithdrawalEndDate) })}
							</p>
						)}
						{record && (
							<Button look="danger" icon="icon-[ph--trash-bold]" onClick={remove}>
								{t('health.delete')}
							</Button>
						)}
					</>
				)}
			</div>
		</Page>
	)
}

export default function HealthFormPage() {
	const { t } = useTranslation()
	const { animalUuid = '', recordUuid } = useParams()
	return (
		<LoadedPage title={t('health.title')} back={AppRoutes.ANIMALS} query={useAnimal(animalUuid)}>
			{(animal) => (
				<Form
					animal={animal}
					record={animal.healthRecords.find(({ uuid }) => uuid === recordUuid)}
				/>
			)}
		</LoadedPage>
	)
}
