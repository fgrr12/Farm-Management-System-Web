import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useSession } from '@/store/useSession'

import { useAllFarms } from '@/api/hooks'

import { Page } from '@/components/Page'
import { Button, Icon, Loaded } from '@/components/ui'

import { FarmForm } from './Farm.page'

/** Only the admin sees more than one farm; here they say which one is on screen. */
export default function FarmsPage() {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const { farmUuid, setFarmUuid } = useSession()
	const farms = useAllFarms(true)
	const [adding, setAdding] = useState(false)
	if (adding) return <FarmForm />

	return (
		<Page title={t('nav.farms')} subtitle={t('farms.help')} back={AppRoutes.MORE}>
			<Loaded query={farms}>
				{(all) => (
					<ul className="rows">
						{all.map(({ uuid, name, address }) => (
							<li key={uuid}>
								<button
									type="button"
									aria-pressed={uuid === farmUuid}
									className="flex min-h-[74px] w-full items-center gap-3 text-left hover:bg-panel"
									onClick={() => {
										setFarmUuid(uuid)
										navigate(AppRoutes.TODAY)
									}}
								>
									<span className="flex-1">
										<span className="block font-bold">{name}</span>
										<span className="block text-[0.94rem] text-muted">{address}</span>
									</span>
									{uuid === farmUuid && <Icon icon="icon-[ph--check-circle-fill]" />}
								</button>
							</li>
						))}
					</ul>
				)}
			</Loaded>
			<Button
				look="outline"
				icon="icon-[ph--plus-bold]"
				className="mt-5 w-full"
				onClick={() => setAdding(true)}
			>
				{t('farms.add')}
			</Button>
		</Page>
	)
}
