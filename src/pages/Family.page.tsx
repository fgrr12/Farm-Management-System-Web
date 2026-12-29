import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, useParams } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { ask } from '@/store/useUi'

import { useAnimal, useFarm, useSave } from '@/api/hooks'

import { AnimalPicker } from '@/components/AnimalPicker'
import { EarTag } from '@/components/EarTag'
import { TextField } from '@/components/fields'
import { LoadedPage, Page } from '@/components/Page'
import { Button, Choice, Icon, Row, Section } from '@/components/ui'

import type { Animal, AnimalDetails, Gender, RelatedAnimal, Relationship } from '@/types'

type Kind = 'Mother' | 'Father' | 'calf'

const asChild = (gender: Gender): Relationship => (gender === 'Male' ? 'Son' : 'Daughter')
const asParent = (gender: Gender): Relationship => (gender === 'Male' ? 'Father' : 'Mother')

const Content = ({ animal }: { animal: AnimalDetails }) => {
	const { t } = useTranslation()
	const breeds = useFarm().data?.breeds
	const { save, saving } = useSave()
	const [kind, setKind] = useState<Kind | null>(null)
	const [outside, setOutside] = useState('')
	const { parents, children } = animal.relatedAnimals
	const taken = new Set([
		animal.uuid,
		...parents.map(({ parent }) => parent.animalUuid),
		...children.map(({ child }) => child.animalUuid),
	])
	const has = (relation: Relationship) => parents.some(({ parent }) => parent.relation === relation)

	const describe = (
		one: Pick<Animal, 'uuid' | 'animalId'> & { breedUuid?: string },
		relation: Relationship
	): RelatedAnimal => ({
		animalUuid: one.uuid,
		animalId: one.animalId,
		breed: breeds?.find(({ uuid }) => uuid === one.breedUuid)?.name ?? '',
		relation,
	})

	const add = async (other: Pick<Animal, 'uuid' | 'animalId'> & Partial<Animal>) => {
		const relation =
			kind === 'calf'
				? {
						parent: describe(animal, asParent(animal.gender)),
						child: describe(other, asChild(other.gender ?? 'Female')),
					}
				: {
						parent: describe(other, kind as Relationship),
						child: describe(animal, asChild(animal.gender)),
					}
		const { ok } = await save(
			{ fn: 'relations', operation: 'upsertRelation', params: { relation } },
			t('form.saved')
		)
		if (ok) {
			setKind(null)
			setOutside('')
		}
	}

	const remove = async (relationUuid: string, { animalId, relation }: RelatedAnimal) => {
		const sure = await ask({
			title: t('family.deleteQuestion', { number: animalId, relation: t(`relation.${relation}`) }),
			message: t('family.deleteMessage'),
			accept: t('family.deleteAccept'),
			danger: true,
		})
		if (!sure) return
		await save(
			{ fn: 'relations', operation: 'deleteRelation', params: { relationUuid } },
			t('form.deleted')
		)
	}

	const relatives = [
		...parents.map(({ uuid, parent }) => ({ uuid, relative: parent })),
		...children.map(({ uuid, child }) => ({ uuid, relative: child })),
	]

	return (
		<Page
			title={t('family.title', { number: animal.animalId })}
			back={generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })}
		>
			{relatives.length === 0 && <p className="text-muted">{t('family.empty')}</p>}
			<div className="rows">
				{relatives.map(({ uuid, relative }) => (
					<Row
						key={uuid}
						lead={<EarTag number={relative.animalId} />}
						title={t(`relation.${relative.relation}`)}
						detail={relative.breed}
						trail={
							<button
								type="button"
								disabled={saving}
								aria-label={t('family.remove', { number: relative.animalId })}
								className="grid size-12 place-items-center rounded-lg text-bad hover:bg-panel"
								onClick={() => remove(uuid, relative)}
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
								<Button
									busy={saving}
									className="mb-7"
									onClick={() => add({ uuid: crypto.randomUUID(), animalId: outside.trim() })}
								>
									{t('form.save')}
								</Button>
							)}
						</div>
					)}
					<AnimalPicker
						only={({ uuid, gender }) =>
							!taken.has(uuid) &&
							(kind === 'calf' || gender === (kind === 'Mother' ? 'Female' : 'Male'))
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
