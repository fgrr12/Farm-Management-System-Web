import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { AppRoutes } from '@/config/routes'

import { showToast } from '@/store/useUi'

import { useFarm, useSave } from '@/api/hooks'

import { TextField } from '@/components/fields'
import { LoadedPage, Page, SaveButton } from '@/components/Page'
import { Button, Empty } from '@/components/ui'

import { email, required, text } from '@/lib/schema'
import type { TaxDetails } from '@/types'

const schema = z.object({
	name: required(100),
	id: required(50),
	phone: text(20),
	email,
	address: text(200),
	activities: z.array(z.object({ name: required(100), code: required(20) })),
})

const Form = ({ details, onClose }: { details: TaxDetails | null; onClose: () => void }) => {
	const { t } = useTranslation()
	const { save, saving } = useSave()
	const {
		register,
		control,
		handleSubmit,
		formState: { errors },
	} = useForm({
		resolver: zodResolver(schema),
		defaultValues: {
			name: details?.name ?? '',
			id: details?.id ?? '',
			phone: details?.phone ?? '',
			email: details?.email ?? '',
			address: details?.address ?? '',
			activities: details?.activities ?? [],
		},
	})
	const activities = useFieldArray({ control, name: 'activities' })

	const submit = handleSubmit(async (values) => {
		const { ok } = await save(
			{
				fn: 'taxDetails',
				operation: 'upsertTaxDetails',
				params: { taxDetails: { status: true, ...(details && { uuid: details.uuid }), ...values } },
			},
			t('form.saved')
		)
		if (ok) onClose()
	})

	return (
		<Page
			title={t('nav.taxDetails')}
			back={AppRoutes.MORE}
			onSubmit={submit}
			footer={
				<div className="grid grid-cols-[auto_1fr] gap-3">
					<Button look="plain" className="!text-on-bar hover:!bg-white/10" onClick={onClose}>
						{t('actions.cancel')}
					</Button>
					<SaveButton busy={saving}>{t('form.save')}</SaveButton>
				</div>
			}
		>
			<div className="space-y-6">
				<TextField label={t('tax.name')} error={errors.name?.message} {...register('name')} />
				<TextField label={t('tax.id')} error={errors.id?.message} {...register('id')} />
				<TextField
					type="email"
					inputMode="email"
					autoCapitalize="none"
					label={t('tax.email')}
					error={errors.email?.message}
					{...register('email')}
				/>
				<TextField
					type="tel"
					label={t('account.phone')}
					optional
					error={errors.phone?.message}
					{...register('phone')}
				/>
				<TextField
					label={t('farm.address')}
					optional
					error={errors.address?.message}
					{...register('address')}
				/>
				<fieldset>
					<legend className="text-xl font-extrabold">{t('tax.activities')}</legend>
					{activities.fields.map((field, index) => (
						<div key={field.id} className="mt-4 space-y-3 border-b border-line pb-4">
							<TextField
								label={t('tax.activityName')}
								error={errors.activities?.[index]?.name?.message}
								{...register(`activities.${index}.name`)}
							/>
							<div className="flex items-end gap-3">
								<div className="flex-1">
									<TextField
										label={t('tax.activityCode')}
										inputMode="decimal"
										error={errors.activities?.[index]?.code?.message}
										{...register(`activities.${index}.code`)}
									/>
								</div>
								<Button look="danger" onClick={() => activities.remove(index)}>
									{t('actions.remove')}
								</Button>
							</div>
						</div>
					))}
					<Button
						look="outline"
						icon="icon-[ph--plus-bold]"
						className="mt-4"
						onClick={() => activities.append({ name: '', code: '' })}
					>
						{t('tax.addActivity')}
					</Button>
				</fieldset>
			</div>
		</Page>
	)
}

/** On screen, the details to read out. On paper, a card the size of a bank card to cut and fold. */
const Card = ({ details, onEdit }: { details: TaxDetails; onEdit: () => void }) => {
	const { t } = useTranslation()
	const lines = [
		[t('tax.name'), details.name],
		[t('tax.id'), details.id],
		[t('tax.email'), details.email],
		[t('account.phone'), details.phone],
		[t('farm.address'), details.address],
	].filter(([, value]) => value)
	const activities = details.activities.map(({ code, name }) => `${code} ${name}`)

	const share = async () => {
		const message = [
			...lines.map(([label, value]) => `${label}: ${value}`),
			...(activities.length ? [`${t('tax.activities')}: ${activities.join('; ')}`] : []),
		].join('\n')
		if (navigator.share) await navigator.share({ text: message }).catch(() => {})
		else {
			await navigator.clipboard.writeText(message)
			showToast(t('employees.copied'))
		}
	}

	return (
		<Page title={t('nav.taxDetails')} subtitle={t('tax.help')} back={AppRoutes.MORE}>
			<div className="print:hidden">
				<dl className="rows">
					{lines.map(([label, value]) => (
						<div key={label} className="py-3">
							<dt className="text-[0.94rem] text-muted">{label}</dt>
							<dd className="text-lg font-bold break-words select-all">{value}</dd>
						</div>
					))}
					{activities.length > 0 && (
						<div className="py-3">
							<dt className="text-[0.94rem] text-muted">{t('tax.activities')}</dt>
							{activities.map((activity) => (
								<dd key={activity} className="text-lg font-bold">
									{activity}
								</dd>
							))}
						</div>
					)}
				</dl>
				<div className="mt-6 flex flex-col gap-3">
					<Button big icon="icon-[ph--share-network-bold]" onClick={share}>
						{t('tax.share')}
					</Button>
					<Button look="outline" big icon="icon-[ph--printer-bold]" onClick={() => window.print()}>
						{t('tax.print')}
					</Button>
					<Button look="outline" big icon="icon-[ph--pencil-simple-bold]" onClick={onEdit}>
						{t('tax.edit')}
					</Button>
				</div>
			</div>

			<div className="hidden text-[7.5pt] leading-tight text-black print:flex">
				<div className="h-[54mm] w-[86mm] border border-black p-[4mm]">
					<p className="mb-[2mm] text-[10pt] font-extrabold">{t('tax.cardTitle')}</p>
					{lines.map(([label, value]) => (
						<p key={label} className="mb-[1mm]">
							{label}: <strong>{value}</strong>
						</p>
					))}
				</div>
				<div className="h-[54mm] w-[86mm] border border-l-0 border-dashed border-black p-[4mm]">
					<p className="mb-[2mm] text-[10pt] font-extrabold">{t('tax.activities')}</p>
					{activities.map((activity) => (
						<p key={activity} className="mb-[1mm]">
							{activity}
						</p>
					))}
				</div>
			</div>
		</Page>
	)
}

const Content = ({ details }: { details: TaxDetails | null }) => {
	const { t } = useTranslation()
	const [editing, setEditing] = useState(false)

	if (editing) return <Form details={details} onClose={() => setEditing(false)} />
	if (details) return <Card details={details} onEdit={() => setEditing(true)} />
	return (
		<Page title={t('nav.taxDetails')} back={AppRoutes.MORE}>
			<Empty icon="icon-[ph--identification-card-bold]" title={t('tax.empty')}>
				<Button big onClick={() => setEditing(true)}>
					{t('tax.add')}
				</Button>
			</Empty>
		</Page>
	)
}

export default function TaxDetailsPage() {
	const { t } = useTranslation()
	return (
		<LoadedPage title={t('nav.taxDetails')} back={AppRoutes.MORE} query={useFarm()}>
			{({ taxDetails }) => <Content details={taxDetails} />}
		</LoadedPage>
	)
}
