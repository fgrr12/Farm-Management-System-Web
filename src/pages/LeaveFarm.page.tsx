import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, useNavigate, useParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { ask } from '@/store/useUi'

import { keepAnimal, useAnimal, useSave } from '@/api/hooks'

import { EarTag } from '@/components/EarTag'
import { TextField } from '@/components/fields'
import { LoadedPage, Page, SaveButton } from '@/components/Page'
import { useHowItIs } from '@/components/StatusText'
import { Choice } from '@/components/ui'

import { friendlyDate, isOnFarm, today, waitsUntil } from '@/lib/format'
import type { AnimalDetails } from '@/types'

const Form = ({ animal }: { animal: AnimalDetails }) => {
	const howItIs = useHowItIs()
	const { t } = useTranslation()
	const navigate = useNavigate()
	const { save, saving } = useSave()
	const present = isOnFarm(animal)
	const [why, setWhy] = useState<'sold' | 'dead' | 'lost' | 'mistake' | 'back' | undefined>(
		present ? undefined : 'back'
	)
	const [checked, setChecked] = useState(false)
	const [date, setDate] = useState(today)
	// Whoever only wrote down the wait for the milk is told too: the medicine is still in the meat.
	const medicineUntil = [
		waitsUntil(animal.healthRecords, 'meatWithdrawalEndDate', date),
		waitsUntil(animal.healthRecords, 'withdrawalEndDate', date),
	]
		.filter((end) => end !== undefined)
		.sort()
		.at(-1)
	const back = generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })

	const submit = async () => {
		setChecked(true)
		if (!why) return
		if (why === 'mistake') {
			const sure = await ask({
				title: t('leave.deleteQuestion', { number: animal.animalId }),
				message: t('leave.deleteMessage'),
				accept: t('leave.deleteAccept'),
				danger: true,
			})
			if (!sure) return
			const { ok } = await save(
				{
					fn: 'animals',
					operation: 'updateAnimalStatus',
					params: { animalUuid: animal.uuid },
				},
				t('leave.deleted')
			)
			if (ok) navigate(AppRoutes.ANIMALS, { replace: true })
			return
		}

		if (why === 'sold' && medicineUntil) {
			const sure = await ask({
				title: t('leave.medicineQuestion'),
				message: t('leave.medicine', { date: friendlyDate(medicineUntil) }),
				accept: t('leave.medicineAccept'),
				danger: true,
			})
			if (!sure) return
		}

		const changes = {
			uuid: animal.uuid,
			soldDate: why === 'sold' ? date : null,
			deathDate: why === 'dead' ? date : null,
			lostDate: why === 'lost' ? date : null,
		}
		const { ok, queued } = await save(
			{ fn: 'animals', operation: 'upsertAnimal', params: { animal: changes } },
			t('form.saved')
		)
		if (queued) keepAnimal(changes)
		if (ok) navigate(back, { replace: true })
	}

	return (
		<Page
			title={present ? t('leave.title') : t('leave.back')}
			back={back}
			onSubmit={submit}
			footer={
				<SaveButton busy={saving}>
					{why === 'mistake' ? t('leave.deleteAccept') : t('form.save')}
				</SaveButton>
			}
		>
			<div className="space-y-6">
				<EarTag number={animal.animalId} size={84} look={howItIs(animal).look} />
				<Choice
					label={t('leave.why')}
					name="why"
					columns="grid-cols-1"
					value={why}
					error={checked && !why ? t('errors.choose') : undefined}
					onChange={setWhy}
					options={[
						...(present
							? []
							: [
									{
										value: 'back' as const,
										label: t('leave.isBack'),
										icon: 'icon-[ph--arrow-u-up-left-bold]',
									},
								]),
						{
							value: 'sold',
							label: t('leave.sold'),
							icon: 'icon-[ph--currency-circle-dollar-bold]',
						},
						{ value: 'dead', label: t('leave.dead'), icon: 'icon-[ph--x-circle-bold]' },
						{
							value: 'lost',
							label: t('leave.lost'),
							icon: 'icon-[ph--question-bold]',
						},
						{ value: 'mistake', label: t('leave.mistake'), icon: 'icon-[ph--trash-bold]' },
					]}
				/>
				{(why === 'sold' || why === 'dead' || why === 'lost') && (
					<TextField
						type="date"
						label={t('leave.when')}
						max={today()}
						required
						value={date}
						onChange={(event) => event.target.value && setDate(event.target.value)}
					/>
				)}
				{why === 'sold' && medicineUntil && (
					<p className="font-bold text-bad">
						{t('leave.medicine', { date: friendlyDate(medicineUntil) })}
					</p>
				)}
				{why === 'sold' && animal.officialId && <p>{t('leave.guide')}</p>}
				{(why === 'dead' || why === 'lost') && animal.officialId && <p>{t('leave.report')}</p>}
			</div>
		</Page>
	)
}

export default function LeaveFarmPage() {
	const { t } = useTranslation()
	const { animalUuid } = useParams()
	return (
		<LoadedPage title={t('leave.title')} back={AppRoutes.ANIMALS} query={useAnimal(animalUuid)}>
			{(animal) => <Form animal={animal} />}
		</LoadedPage>
	)
}
