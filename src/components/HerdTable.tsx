import clsx from 'clsx'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath, Link, useNavigate } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useFarm } from '@/api/hooks'

import { ageOf, capitalize, formatNumber, isOnFarm, weightUnit } from '@/lib/format'
import { isUnwell } from '@/lib/health'
import { type HerdOrder, inOrder } from '@/lib/herd'
import type { Animal } from '@/types'
import { EarTag } from './EarTag'
import { Icon } from './ui'

const COLUMNS: (HerdOrder | 'officialId')[] = [
	'number',
	'breed',
	'gender',
	'age',
	'weight',
	'officialId',
	'status',
]

/** The herd on a computer: everything known of each animal in one line, in the order one asks for. */
export const HerdTable = ({
	animals,
	breedOf,
	statusText,
}: {
	animals: Animal[]
	breedOf: (animal: Animal) => string
	statusText: (animal: Animal) => string
}) => {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const farm = useFarm().data?.farm
	const [{ by, down }, setOrder] = useState<{ by: HerdOrder; down: boolean }>({
		by: 'number',
		down: false,
	})
	const sorted = inOrder(animals, by, down, { breed: breedOf, status: statusText })

	return (
		<table className="mt-4 w-full text-left">
			<thead>
				<tr className="border-b-[2.5px] border-edge">
					{COLUMNS.map((column) => {
						const label = t(`animals.column.${column}`)
						const right = column === 'weight'
						if (column === 'officialId') {
							return (
								<th key={column} scope="col" className="px-3">
									{label}
								</th>
							)
						}
						const on = column === by
						return (
							<th
								key={column}
								scope="col"
								aria-sort={on ? (down ? 'descending' : 'ascending') : undefined}
								className={clsx(right && 'text-right')}
							>
								<button
									type="button"
									className="inline-flex min-h-12 items-center gap-1.5 rounded-lg px-3 font-bold hover:bg-panel"
									onClick={() => setOrder({ by: column, down: on && !down })}
								>
									{label}
									<Icon
										icon={
											on
												? down
													? 'icon-[ph--caret-down-bold]'
													: 'icon-[ph--caret-up-bold]'
												: 'icon-[ph--caret-up-down-bold]'
										}
										className={clsx('size-4', !on && 'text-muted')}
									/>
								</button>
							</th>
						)
					})}
				</tr>
			</thead>
			<tbody>
				{sorted.map((animal) => {
					const page = generatePath(AppRoutes.ANIMAL, { animalUuid: animal.uuid })
					const present = isOnFarm(animal)
					return (
						// The link in the first cell is for the keyboard; the mouse can use the whole line.
						<tr
							key={animal.uuid}
							className="cursor-pointer border-b border-line hover:bg-panel"
							onClick={({ target }) => {
								if (!(target as Element).closest('a')) navigate(page)
							}}
						>
							<th scope="row" className="px-3 py-1.5">
								<Link
									to={page}
									aria-label={t('animal.title', { number: animal.animalId })}
									className="inline-block rounded-lg"
								>
									<EarTag number={animal.animalId} size={46} gone={!present} />
								</Link>
							</th>
							<td className="px-3 font-bold">{breedOf(animal)}</td>
							<td className="px-3">{t(`gender.${animal.gender}`)}</td>
							<td className="px-3">{animal.birthDate && capitalize(ageOf(animal.birthDate))}</td>
							<td className="px-3 text-right tabular-nums">
								{animal.weight > 0 && `${formatNumber(animal.weight)} ${weightUnit(farm)}`}
							</td>
							<td className="px-3 tabular-nums">{animal.officialId}</td>
							<td
								className={clsx(
									'px-3',
									present && isUnwell(animal.healthStatus) && 'font-bold text-bad'
								)}
							>
								{statusText(animal)}
							</td>
						</tr>
					)
				})}
			</tbody>
		</table>
	)
}
