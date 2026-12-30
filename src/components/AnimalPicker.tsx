import { type ReactNode, useDeferredValue, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAnimals, useFarm } from '@/api/hooks'

import { byNumber, isOnFarm } from '@/lib/format'
import type { Animal } from '@/types'
import { EarTag } from './EarTag'
import { useHowItIs } from './StatusText'
import { Empty, Icon, Loaded } from './ui'

export const SearchBox = ({
	value,
	onChange,
	placeholder,
}: {
	value: string
	onChange: (value: string) => void
	placeholder?: string
}) => {
	const { t } = useTranslation()
	return (
		<div className="control flex items-center gap-2.5">
			<Icon icon="icon-[ph--magnifying-glass-bold]" />
			<input
				type="search"
				value={value}
				onChange={(event) => onChange(event.target.value)}
				placeholder={placeholder ?? t('animals.search')}
				aria-label={t('animals.search')}
				autoComplete="off"
				enterKeyHint="search"
				className="h-12 w-full bg-transparent outline-none placeholder:font-medium placeholder:text-muted"
			/>
		</div>
	)
}

/** Finds animals by tag number first, then by breed or colour. */
export const useAnimalSearch = (animals: Animal[]) => {
	const [text, setText] = useState('')
	const breeds = useFarm().data?.breeds
	const wanted = useDeferredValue(text.trim().toLowerCase())
	const breedOf = (animal: Animal) =>
		breeds?.find(({ uuid }) => uuid === animal.breedUuid)?.name ?? ''

	const found = animals
		.filter(
			(animal) =>
				!wanted ||
				animal.animalId.toLowerCase().includes(wanted) ||
				breedOf(animal).toLowerCase().includes(wanted) ||
				animal.color?.toLowerCase().includes(wanted)
		)
		.sort(byNumber)

	return { text, setText, found, breedOf }
}

const List = ({
	animals,
	onPick,
	emptyText,
}: {
	animals: Animal[]
	onPick: (animal: Animal) => void
	emptyText?: string
}) => {
	const { t } = useTranslation()
	const { text, setText, found, breedOf } = useAnimalSearch(animals)
	const howItIs = useHowItIs()

	return (
		<>
			<SearchBox value={text} onChange={setText} />
			{found.length === 0 ? (
				<Empty
					icon="icon-[ph--magnifying-glass-bold]"
					title={text ? t('animals.notFound', { text }) : (emptyText ?? t('animals.none'))}
				/>
			) : (
				<ul className="rows rows-long mt-2">
					{found.map((animal) => {
						const { look, words } = howItIs(animal)
						return (
							<li key={animal.uuid}>
								<button
									type="button"
									onClick={() => onPick(animal)}
									className="flex min-h-[74px] w-full items-center gap-3.5 py-2 text-left hover:bg-panel"
								>
									<EarTag number={animal.animalId} look={look} />
									<span className="flex-1 font-bold">
										{[breedOf(animal), t(`gender.${animal.gender}`)].filter(Boolean).join(' · ')}
										{look && <span className="block font-normal text-muted">{words}</span>}
									</span>
									<Icon icon="icon-[ph--caret-right-bold]" className="size-5" />
								</button>
							</li>
						)
					})}
				</ul>
			)}
		</>
	)
}

/** "Which animal?" as a whole screen of tags. */
export const AnimalPicker = ({
	only = () => true,
	onPick,
	emptyText,
	children,
}: {
	only?: (animal: Animal) => boolean
	onPick: (animal: Animal) => void
	emptyText?: string
	children?: ReactNode
}) => (
	<>
		{children}
		<Loaded query={useAnimals()}>
			{(animals) => (
				<List
					animals={animals.filter((animal) => isOnFarm(animal) && only(animal))}
					onPick={onPick}
					emptyText={emptyText}
				/>
			)}
		</Loaded>
	</>
)
