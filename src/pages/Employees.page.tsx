import { useTranslation } from 'react-i18next'
import { generatePath } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useEmployees } from '@/api/hooks'

import { Page } from '@/components/Page'
import { ButtonLink, Empty, Icon, Loaded, Row } from '@/components/ui'

export default function EmployeesPage() {
	const { t } = useTranslation()

	return (
		<Page title={t('nav.employees')} back={AppRoutes.MORE}>
			<ButtonLink
				to={AppRoutes.ADD_EMPLOYEE}
				big
				icon="icon-[ph--plus-bold]"
				className="mb-3 w-full"
			>
				{t('employees.add')}
			</ButtonLink>
			<Loaded query={useEmployees()}>
				{(employees) =>
					employees.length === 0 ? (
						<Empty icon="icon-[ph--users-bold]" title={t('employees.empty')} />
					) : (
						<ul className="rows">
							{employees.map(({ uuid, name, lastName, phone, role }) => (
								<li key={uuid} className="flex items-center gap-2">
									<div className="min-w-0 flex-1">
										<Row
											to={generatePath(AppRoutes.EDIT_EMPLOYEE, { employeeUuid: uuid })}
											title={`${name} ${lastName}`}
											detail={[t(`role.${role}`), phone].filter(Boolean).join(' · ')}
										/>
									</div>
									{phone && (
										<a
											href={`tel:${phone.replace(/[^\d+]/g, '')}`}
											aria-label={t('employees.call', { name })}
											className="inline-flex min-h-[54px] shrink-0 items-center gap-2 rounded-control border-[2.5px] border-edge px-3.5 font-bold hover:bg-panel"
										>
											<Icon icon="icon-[ph--phone-bold]" />
											{t('employees.callShort')}
										</a>
									)}
								</li>
							))}
						</ul>
					)
				}
			</Loaded>
		</Page>
	)
}
