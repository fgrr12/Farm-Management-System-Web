import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import { usePublicAnimal } from '@/api/hooks'

import { EarTag } from '@/components/EarTag'
import { Page } from '@/components/Page'
import { Icon, Loaded, Row, Section } from '@/components/ui'

import { ageOf, capitalize, formatNumber, friendlyDate, weightUnit } from '@/lib/format'
import { HEALTH_ICONS } from '@/lib/health'
import { photoUrl } from '@/lib/photo'
import { Facts } from './Animal.page'

/** What a buyer sees when someone sends them the link of an animal. */
export default function PublicAnimalPage() {
	const { t } = useTranslation()
	const query = usePublicAnimal(useParams().animalUuid)

	return (
		<Page title={query.data?.farm.name ?? t('app.name')} subtitle={t('public.subtitle')}>
			<Loaded query={query}>
				{({ animal, farm, vaccines }) => (
					<>
						<div className="flex items-center gap-5">
							<EarTag number={animal.animalId} size={112} />
							<div>
								<p className="text-2xl leading-tight font-extrabold">
									{[animal.breed, t(`gender.${animal.gender}`)].filter(Boolean).join(' · ')}
								</p>
								{animal.birthDate && (
									<p className="text-lg">{t('animal.age', { age: ageOf(animal.birthDate) })}</p>
								)}
							</div>
						</div>
						{animal.picture && (
							<img
								src={photoUrl(animal.picture)}
								alt={t('animal.photoOf', { number: animal.animalId })}
								className="mt-6 max-h-96 w-full rounded-control bg-panel object-contain"
							/>
						)}
						<Section title={t('animal.data')}>
							<Facts
								facts={[
									[t('animal.fields.species'), animal.species],
									[
										t('animal.fields.weight'),
										animal.weight > 0 && `${formatNumber(animal.weight)} ${weightUnit(farm)}`,
									],
									[t('animal.fields.color'), animal.color],
									[
										t('animal.fields.birthDate'),
										animal.birthDate && friendlyDate(animal.birthDate),
									],
									[t('animal.fields.origin'), animal.origin],
								]}
							/>
						</Section>
						{vaccines.length > 0 && (
							<Section title={t('public.vaccines')}>
								<div className="rows">
									{vaccines.map((vaccine) => (
										<Row
											key={`${vaccine.date}${vaccine.name}`}
											lead={<Icon icon={HEALTH_ICONS[vaccine.type]} className="mx-1 size-8" />}
											title={vaccine.name}
											detail={`${t(`healthType.${vaccine.type}`)} · ${capitalize(friendlyDate(vaccine.date))}`}
										/>
									))}
								</div>
							</Section>
						)}
					</>
				)}
			</Loaded>
		</Page>
	)
}
