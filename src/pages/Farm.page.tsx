import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'

import { AppRoutes } from '@/config/routes'

import { useSession } from '@/store/useSession'

import { useAnimals, useFarm, useSave } from '@/api/hooks'

import { SelectField, TextField } from '@/components/fields'
import { LoadedPage, Page, SaveButton } from '@/components/Page'
import { Choice } from '@/components/ui'

import i18n from '@/i18n'
import { required, text } from '@/lib/schema'
import type { Farm } from '@/types'
import { Facts } from './Animal.page'

const schema = z.object({
	name: required(100),
	address: text(200),
	senasaCode: text(50),
	cvo: text(50),
	liquidUnit: z.enum(['L', 'Gal']),
	weightUnit: z.enum(['Kg', 'P']),
	temperatureUnit: z.enum(['°C', '°F']),
	language: z.enum(['spa', 'eng']),
	timezone: z.string(),
})

const here = Intl.DateTimeFormat().resolvedOptions().timeZone
/** "America/Costa_Rica" is "Costa Rica" to a person. */
const cityOf = (zone: string) => zone.split('/').at(-1)!.replaceAll('_', ' ')

/** Also creates one: that is what the admin's "new farm" opens. */
export const FarmForm = ({ farm, inUse }: { farm?: Farm; inUse?: boolean }) => {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const { save, saveNow, saving } = useSave()
	const {
		register,
		handleSubmit,
		watch,
		setValue,
		formState: { errors },
	} = useForm({
		resolver: zodResolver(schema),
		defaultValues: {
			name: farm?.name ?? '',
			address: farm?.address ?? '',
			senasaCode: farm?.senasaCode ?? '',
			cvo: farm?.cvo ?? '',
			liquidUnit: farm?.liquidUnit ?? 'L',
			weightUnit: farm?.weightUnit ?? 'Kg',
			temperatureUnit: farm?.temperatureUnit ?? '°C',
			language: farm?.language ?? (i18n.language as Farm['language']),
			timezone: farm?.timezone || here,
		},
	})
	const back = farm ? AppRoutes.MORE : AppRoutes.FARMS
	const timezone = watch('timezone')
	// The browser's list can lack the name this phone or the farm goes by.
	const zones = [...new Set([...Intl.supportedValuesOf('timeZone'), here, farm?.timezone || here])]

	const submit = handleSubmit(async ({ liquidUnit, weightUnit, temperatureUnit, ...values }) => {
		const request = {
			fn: 'farms',
			operation: 'upsertFarm',
			params: {
				farm: {
					...(farm && { uuid: farm.uuid }),
					...values,
					...(!inUse && { liquidUnit, weightUnit, temperatureUnit }),
				},
			},
		}
		if (farm) {
			const { ok } = await save(request, t('form.saved'))
			if (ok) navigate(back, { replace: true })
			return
		}
		const data = await saveNow<{ uuid: string }>(request)
		if (!data) return
		useSession.getState().setFarmUuid(data.uuid)
		navigate(AppRoutes.TODAY, { replace: true })
	})

	return (
		<Page
			title={farm ? t('nav.farm') : t('farms.add')}
			back={back}
			onSubmit={submit}
			footer={<SaveButton busy={saving}>{t('form.save')}</SaveButton>}
		>
			<div className="space-y-6">
				<TextField label={t('farm.name')} error={errors.name?.message} {...register('name')} />
				<TextField
					label={t('farm.address')}
					optional
					error={errors.address?.message}
					{...register('address')}
				/>
				<TextField
					label={t('farm.senasaCode')}
					hint={t('farm.senasaCodeHint')}
					optional
					autoComplete="off"
					error={errors.senasaCode?.message}
					{...register('senasaCode')}
				/>
				<TextField
					label={t('farm.cvo')}
					hint={t('farm.cvoHint')}
					optional
					autoComplete="off"
					error={errors.cvo?.message}
					{...register('cvo')}
				/>
				<SelectField
					label={t('farm.timezone')}
					hint={t('farm.timezoneNow', {
						time: new Date().toLocaleTimeString(t('dates.locale'), {
							timeZone: timezone,
							hour: 'numeric',
							minute: '2-digit',
						}),
					})}
					{...register('timezone')}
				>
					{zones
						.sort((a, b) => cityOf(a).localeCompare(cityOf(b)))
						.map((zone) => (
							<option key={zone} value={zone}>
								{cityOf(zone)}
							</option>
						))}
				</SelectField>
				{farm && inUse ? (
					<div>
						<Facts
							facts={[
								[t('farm.milkIn'), t(`farm.units.${farm.liquidUnit}`)],
								[t('farm.weightIn'), t(`farm.units.${farm.weightUnit}`)],
								[t('farm.temperatureIn'), farm.temperatureUnit],
							]}
						/>
						<p className="mt-2 text-[0.94rem] text-muted">{t('farm.unitsFixed')}</p>
					</div>
				) : (
					<>
						<Choice
							label={t('farm.milkIn')}
							name="liquidUnit"
							value={watch('liquidUnit')}
							onChange={(value) => setValue('liquidUnit', value)}
							options={[
								{ value: 'L', label: t('farm.units.L') },
								{ value: 'Gal', label: t('farm.units.Gal') },
							]}
						/>
						<Choice
							label={t('farm.weightIn')}
							name="weightUnit"
							value={watch('weightUnit')}
							onChange={(value) => setValue('weightUnit', value)}
							options={[
								{ value: 'Kg', label: t('farm.units.Kg') },
								{ value: 'P', label: t('farm.units.P') },
							]}
						/>
						<Choice
							label={t('farm.temperatureIn')}
							name="temperatureUnit"
							value={watch('temperatureUnit')}
							onChange={(value) => setValue('temperatureUnit', value)}
							options={[
								{ value: '°C', label: '°C' },
								{ value: '°F', label: '°F' },
							]}
						/>
					</>
				)}
				<Choice
					label={t('farm.language')}
					name="language"
					value={watch('language')}
					onChange={(value) => setValue('language', value)}
					options={[
						{ value: 'spa', label: 'Español' },
						{ value: 'eng', label: 'English' },
					]}
				/>
			</div>
		</Page>
	)
}

export default function FarmPage() {
	const { t } = useTranslation()
	const animals = useAnimals().data
	return (
		<LoadedPage title={t('nav.farm')} back={AppRoutes.MORE} query={useFarm()}>
			{({ farm }) => <FarmForm farm={farm} inUse={animals?.length !== 0} />}
		</LoadedPage>
	)
}
