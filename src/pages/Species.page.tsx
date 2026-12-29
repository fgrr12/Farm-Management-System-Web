import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AppRoutes } from '@/config/routes'

import { ask } from '@/store/useUi'

import { useAnimals, useFarm, useSave } from '@/api/hooks'

import { Dialog } from '@/components/Dialog'
import { NumberField, TextField } from '@/components/fields'
import { Page } from '@/components/Page'
import { Button, Icon, Loaded, Section } from '@/components/ui'

import { parseDecimal, toInput } from '@/lib/format'
import type { Breed, FarmData, Species } from '@/types'

type Editing =
	{ kind: 'species'; item?: Species } | { kind: 'breed'; item?: Breed; speciesUuid: string }

const Editor = ({ editing, onClose }: { editing: Editing; onClose: () => void }) => {
	const { t } = useTranslation()
	const { save, saving } = useSave()
	const { kind, item } = editing
	const [name, setName] = useState(item?.name ?? '')
	const [gestation, setGestation] = useState(
		kind === 'breed' ? toInput(editing.item?.gestationPeriod ?? 283) : ''
	)
	const [checked, setChecked] = useState(false)
	const days = parseDecimal(gestation)
	const badDays = kind === 'breed' && (!days || Number.isNaN(days))
	const title = t(item ? `species.edit.${kind}` : `species.add.${kind}`)

	const submit = async () => {
		setChecked(true)
		if (!name.trim() || badDays) return
		const { ok } = await save(
			kind === 'species'
				? {
						fn: 'species',
						operation: 'upsertSpecies',
						params: { species: { ...item, name: name.trim() } },
					}
				: {
						fn: 'breeds',
						operation: 'upsertBreed',
						params: {
							breed: {
								...item,
								speciesUuid: editing.speciesUuid,
								name: name.trim(),
								gestationPeriod: days,
							},
						},
					},
			t('form.saved')
		)
		if (ok) onClose()
	}

	const remove = async () => {
		onClose()
		const sure = await ask({
			title: t('species.deleteQuestion', { name: item!.name }),
			accept: t('actions.delete'),
			danger: true,
		})
		if (!sure) return
		await save(
			kind === 'species'
				? {
						fn: 'species',
						operation: 'deleteSpeciesByUuid',
						params: { speciesUuid: item!.uuid },
					}
				: { fn: 'breeds', operation: 'deleteBreedByUuid', params: { breedUuid: item!.uuid } },
			t('form.deleted')
		)
	}

	const uses = useAnimals().data?.filter((animal) =>
		kind === 'species' ? animal.speciesUuid === item?.uuid : animal.breedUuid === item?.uuid
	).length

	return (
		<Dialog label={title} onClose={onClose}>
			<form
				noValidate
				className="space-y-5"
				onSubmit={(event) => {
					event.preventDefault()
					submit()
				}}
			>
				<h2 className="text-2xl font-extrabold">{title}</h2>
				<TextField
					label={t('species.name')}
					maxLength={60}
					value={name}
					onChange={(event) => setName(event.target.value)}
					error={checked && !name.trim() ? 'errors.required' : undefined}
				/>
				{kind === 'breed' && (
					<NumberField
						label={t('species.gestation')}
						hint={t('species.gestationHint')}
						unit={t('health.daysUnit')}
						value={gestation}
						onChange={(event) => setGestation(event.target.value)}
						error={checked && badDays ? 'errors.number' : undefined}
					/>
				)}
				<div className="flex flex-col gap-3">
					<Button type="submit" big busy={saving}>
						{t('form.save')}
					</Button>
					<Button look="outline" big onClick={onClose}>
						{t('actions.cancel')}
					</Button>
					{item &&
						(uses ? (
							<p className="text-center text-muted">{t('species.inUse', { count: uses })}</p>
						) : (
							<Button look="danger" big onClick={remove}>
								{t('calendar.delete')}
							</Button>
						))}
				</div>
			</form>
		</Dialog>
	)
}

const Content = ({ species, breeds }: FarmData) => {
	const { t } = useTranslation()
	const [editing, setEditing] = useState<Editing | null>(null)

	return (
		<>
			{species.map((one) => (
				<Section
					key={one.uuid}
					title={one.name}
					className="mt-6 first:mt-0"
					action={
						<button
							type="button"
							className="grid size-12 place-items-center rounded-lg hover:bg-panel"
							aria-label={t('species.change', { name: one.name })}
							onClick={() => setEditing({ kind: 'species', item: one })}
						>
							<Icon icon="icon-[ph--pencil-simple-bold]" />
						</button>
					}
				>
					<ul className="rows">
						{breeds
							.filter(({ speciesUuid }) => speciesUuid === one.uuid)
							.map((breed) => (
								<li key={breed.uuid}>
									<button
										type="button"
										className="flex min-h-[64px] w-full items-center gap-3 text-left hover:bg-panel"
										onClick={() =>
											setEditing({ kind: 'breed', item: breed, speciesUuid: one.uuid })
										}
									>
										<span className="flex-1 font-bold">{breed.name}</span>
										<span className="text-[0.94rem] text-muted">
											{t('species.days', { count: breed.gestationPeriod })}
										</span>
										<Icon icon="icon-[ph--caret-right-bold]" className="size-5" />
									</button>
								</li>
							))}
					</ul>
					<Button
						look="outline"
						icon="icon-[ph--plus-bold]"
						className="mt-3"
						onClick={() => setEditing({ kind: 'breed', speciesUuid: one.uuid })}
					>
						{t('species.add.breed')}
					</Button>
				</Section>
			))}
			<Button
				look="plain"
				icon="icon-[ph--plus-bold]"
				className="mt-8 -ml-2"
				onClick={() => setEditing({ kind: 'species' })}
			>
				{t('species.add.species')}
			</Button>
			{editing && <Editor editing={editing} onClose={() => setEditing(null)} />}
		</>
	)
}

export default function SpeciesPage() {
	const { t } = useTranslation()
	return (
		<Page title={t('nav.species')} back={AppRoutes.MORE}>
			<Loaded query={useFarm()}>{(data) => <Content {...data} />}</Loaded>
		</Page>
	)
}
