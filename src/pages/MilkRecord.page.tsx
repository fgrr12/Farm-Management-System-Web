import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, Navigate, useParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { ask } from '@/store/useUi'

import { useAnimal, useFarm, useMilkRecords, useSave } from '@/api/hooks'

import { EarTag } from '@/components/EarTag'
import { NumberField, TextField } from '@/components/fields'
import { LoadedPage, Page, SaveButton, useGoBack } from '@/components/Page'
import { useHowItIs } from '@/components/StatusText'
import { Button } from '@/components/ui'

import { capitalize, friendlyDate, parseDecimal, toInput } from '@/lib/format'
import type { AnimalDetails, MilkRecord } from '@/types'

const Form = ({ animal, record }: { animal: AnimalDetails; record: MilkRecord }) => {
	const howItIs = useHowItIs()
	const { t } = useTranslation()
	const { save, saving } = useSave()
	const farm = useFarm().data?.farm
	const [amount, setAmount] = useState(toInput(record.quantity))
	const [notes, setNotes] = useState(record.notes)
	const back = generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })
	const goBack = useGoBack(back)
	const quantity = parseDecimal(amount)
	const error =
		quantity === null ? 'errors.required' : Number.isNaN(quantity) ? 'errors.number' : undefined

	const submit = async () => {
		if (error) return
		const { ok } = await save(
			{
				fn: 'production',
				operation: 'upsertProductionRecord',
				params: { productionRecord: { uuid: record.uuid, quantity, notes } },
			},
			t('form.saved')
		)
		if (ok) goBack()
	}

	const remove = async () => {
		const sure = await ask({
			title: t('milk.deleteQuestion'),
			accept: t('actions.delete'),
			danger: true,
		})
		if (!sure) return
		const { ok } = await save(
			{
				fn: 'production',
				operation: 'updateProductionRecordStatus',
				params: { productionRecordUuid: record.uuid },
			},
			t('form.deleted')
		)
		if (ok) goBack()
	}

	return (
		<Page
			title={t('milk.edit')}
			subtitle={[
				capitalize(friendlyDate(record.date)),
				record.session && t(`session.${record.session}`),
			]
				.filter(Boolean)
				.join(' · ')}
			back={back}
			onSubmit={submit}
			footer={<SaveButton busy={saving}>{t('form.save')}</SaveButton>}
		>
			<div className="space-y-6">
				<EarTag number={animal.animalId} size={84} look={howItIs(animal).look} />
				<NumberField
					label={t('milk.amount')}
					unit={farm?.liquidUnit}
					value={amount}
					onChange={(event) => setAmount(event.target.value)}
					error={error}
				/>
				<TextField
					label={t('form.notes')}
					optional
					maxLength={500}
					value={notes}
					onChange={(event) => setNotes(event.target.value)}
				/>
				<Button look="danger" icon="icon-[ph--trash-bold]" onClick={remove}>
					{t('milk.delete')}
				</Button>
			</div>
		</Page>
	)
}

/** One older than what the animal's page brings. */
const Older = ({ animal, recordUuid }: { animal: AnimalDetails; recordUuid?: string }) => {
	const { t } = useTranslation()
	const back = generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })
	return (
		<LoadedPage title={t('milk.edit')} back={back} query={useMilkRecords(animal.uuid, true)}>
			{(records) => {
				const record = records.find(({ uuid }) => uuid === recordUuid)
				return record ? <Form animal={animal} record={record} /> : <Navigate to={back} replace />
			}}
		</LoadedPage>
	)
}

export default function MilkRecordPage() {
	const { t } = useTranslation()
	const { animalUuid = '', recordUuid } = useParams()
	return (
		<LoadedPage title={t('milk.edit')} back={AppRoutes.ANIMALS} query={useAnimal(animalUuid)}>
			{(animal) => {
				const record = animal.productionRecords.find(({ uuid }) => uuid === recordUuid)
				return record ? (
					<Form animal={animal} record={record} />
				) : (
					<Older animal={animal} recordUuid={recordUuid} />
				)
			}}
		</LoadedPage>
	)
}
