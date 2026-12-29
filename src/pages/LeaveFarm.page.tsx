import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, useNavigate, useParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { ask } from '@/store/useUi'

import { useAnimal, useSave } from '@/api/hooks'

import { EarTag } from '@/components/EarTag'
import { TextField } from '@/components/fields'
import { LoadedPage, Page, SaveButton } from '@/components/Page'
import { Choice } from '@/components/ui'

import { isOnFarm, today } from '@/lib/format'
import type { AnimalDetails } from '@/types'

const Form = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const { save, saving } = useSave()
	const present = isOnFarm(animal)
	const [why, setWhy] = useState<'sold' | 'dead' | 'mistake' | 'back' | undefined>(
		present ? undefined : 'back'
	)
	const [checked, setChecked] = useState(false)
	const [date, setDate] = useState(today)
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

		// Its records stay with their own documents; only the animal itself is sent back.
		const { healthRecords, productionRecords, relatedAnimals, ...own } = animal
		const { ok } = await save(
			{
				fn: 'animals',
				operation: 'upsertAnimal',
				params: {
					animal: {
						...own,
						soldDate: why === 'sold' ? date : null,
						deathDate: why === 'dead' ? date : null,
					},
				},
			},
			t('form.saved')
		)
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
				<EarTag number={animal.animalId} size={84} gone={!present} />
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
						{ value: 'mistake', label: t('leave.mistake'), icon: 'icon-[ph--trash-bold]' },
					]}
				/>
				{(why === 'sold' || why === 'dead') && (
					<TextField
						type="date"
						label={t('leave.when')}
						max={today()}
						required
						value={date}
						onChange={(event) => event.target.value && setDate(event.target.value)}
					/>
				)}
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
