import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, useParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { ask } from '@/store/useUi'

import { keepAnimal, useAnimal, useAnimals, useFarm, useSave } from '@/api/hooks'

import { AnimalPicker } from '@/components/AnimalPicker'
import { EarTag } from '@/components/EarTag'
import { TextField } from '@/components/fields'
import { LoadedPage, Page } from '@/components/Page'
import { useHowItIs } from '@/components/StatusText'
import { Button, Choice, Icon, Row, Section } from '@/components/ui'

import { type Relative, relativesOf } from '@/lib/family'
import type { Animal, AnimalDetails, Relationship } from '@/types'

type Kind = 'Mother' | 'Father' | 'calf'

/** What to write on the animal to say who its mother or father is. Null takes it away. */
const parentFields = (relation: 'Mother' | 'Father', uuid: string | null, name = '') =>
	relation === 'Mother'
		? { motherUuid: uuid, motherName: name }
		: { fatherUuid: uuid, fatherName: name }

const Content = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const herd = useAnimals().data ?? []
	const howItIs = useHowItIs()
	const breeds = useFarm().data?.breeds
	const { save, saving } = useSave()
	const [kind, setKind] = useState<Kind | null>(null)
	const [outside, setOutside] = useState('')
	const relatives = relativesOf(animal, herd)
	const taken = new Set([animal.uuid, ...relatives.map((relative) => relative.animal?.uuid)])
	const has = (wanted: Relationship) => relatives.some(({ relation }) => relation === wanted)
	const own = animal.gender === 'Male' ? 'Father' : 'Mother'

	const write = async (
		uuid: string,
		parent: ReturnType<typeof parentFields>,
		message: 'form.saved' | 'form.deleted'
	) => {
		const changes = { uuid, ...parent }
		const { ok, queued } = await save(
			{ fn: 'animals', operation: 'upsertAnimal', params: { animal: changes } },
			t(message)
		)
		if (queued) keepAnimal(changes)
		return ok
	}

	const add = async (other: Animal | null) => {
		const ok =
			kind === 'calf'
				? await write(other!.uuid, parentFields(own, animal.uuid), 'form.saved')
				: await write(
						animal.uuid,
						parentFields(kind!, other?.uuid ?? null, other ? '' : outside.trim()),
						'form.saved'
					)
		if (ok) {
			setKind(null)
			setOutside('')
		}
	}

	const remove = async ({ relation, name, animal: relative }: Relative) => {
		const sure = await ask({
			title: t('family.deleteQuestion', { number: name, relation: t(`relation.${relation}`) }),
			message: t('family.deleteMessage'),
			accept: t('family.deleteAccept'),
			danger: true,
		})
		if (!sure) return
		if (relation === 'Mother' || relation === 'Father') {
			await write(animal.uuid, parentFields(relation, null), 'form.deleted')
		} else await write(relative!.uuid, parentFields(own, null), 'form.deleted')
	}

	return (
		<Page
			title={t('family.title', { number: animal.animalId })}
			back={generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })}
		>
			{relatives.length === 0 && <p className="text-muted">{t('family.empty')}</p>}
			<div className="rows">
				{relatives.map((relative) => (
					<Row
						key={relative.animal?.uuid ?? relative.relation}
						lead={
							<EarTag
								number={relative.name}
								look={relative.animal && howItIs(relative.animal).look}
							/>
						}
						title={t(`relation.${relative.relation}`)}
						detail={
							relative.animal
								? breeds?.find(({ uuid }) => uuid === relative.animal?.breedUuid)?.name
								: `${relative.name} · ${t('family.outside')}`
						}
						trail={
							<button
								type="button"
								disabled={saving}
								aria-label={t('family.remove', { number: relative.name })}
								className="grid size-12 place-items-center rounded-lg text-bad hover:bg-panel"
								onClick={() => remove(relative)}
							>
								<Icon icon="icon-[ph--trash-bold]" />
							</button>
						}
					/>
				))}
			</div>

			<Section title={t('family.add')}>
				<Choice
					label={t('family.who')}
					hideLabel
					name="kind"
					columns="grid-cols-1 sm:grid-cols-3"
					value={kind ?? undefined}
					onChange={setKind}
					options={[
						...(has('Mother') ? [] : [{ value: 'Mother' as const, label: t('family.mother') }]),
						...(has('Father') ? [] : [{ value: 'Father' as const, label: t('family.father') }]),
						{ value: 'calf' as const, label: t('family.calf') },
					]}
				/>
			</Section>

			{kind && (
				<div className="mt-6 space-y-6">
					{kind !== 'calf' && (
						<div className="flex items-end gap-3">
							<div className="flex-1">
								<TextField
									label={t('family.outside')}
									hint={t('family.outsideHint')}
									maxLength={50}
									value={outside}
									onChange={(event) => setOutside(event.target.value)}
								/>
							</div>
							{outside.trim() && (
								<Button busy={saving} className="mb-7" onClick={() => add(null)}>
									{t('form.save')}
								</Button>
							)}
						</div>
					)}
					<AnimalPicker
						only={({ uuid, gender, ...other }) =>
							!taken.has(uuid) &&
							(kind === 'calf'
								? // One that already has a mother or a father keeps it.
									!(own === 'Mother'
										? other.motherUuid || other.motherName
										: other.fatherUuid || other.fatherName)
								: gender === (kind === 'Mother' ? 'Female' : 'Male'))
						}
						onPick={add}
					>
						<h2 className="mb-2 font-bold">
							{t(kind === 'calf' ? 'family.which' : 'family.fromFarm')}
						</h2>
					</AnimalPicker>
				</div>
			)}
		</Page>
	)
}

export default function FamilyPage() {
	const { t } = useTranslation()
	const { animalUuid } = useParams()
	return (
		<LoadedPage title={t('animal.family')} back={AppRoutes.ANIMALS} query={useAnimal(animalUuid)}>
			{(animal) => <Content animal={animal} />}
		</LoadedPage>
	)
}
