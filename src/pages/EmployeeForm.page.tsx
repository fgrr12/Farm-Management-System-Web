import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'

import { AppRoutes } from '@/config/routes'

import { useSession } from '@/store/useSession'
import { ask, showToast } from '@/store/useUi'

import { useEmployees, useSave } from '@/api/hooks'

import { TextField } from '@/components/fields'
import { LoadedPage, Page, SaveButton } from '@/components/Page'
import { Button, ButtonLink, Choice } from '@/components/ui'

import i18n from '@/i18n'
import { email, required, text } from '@/lib/schema'
import type { User } from '@/types'

const schema = z.object({
	name: required(50),
	lastName: required(50),
	phone: text(20),
	email,
	role: z.enum(['employee', 'owner', 'admin']),
})

interface Access {
	name: string
	email: string
	password: string
}

/** The only time the password is seen: the owner has to hand it over now. */
const Welcome = ({ access }: { access: Access }) => {
	const { t } = useTranslation()
	const message = t('employees.message', {
		name: access.name,
		url: location.origin,
		email: access.email,
		password: access.password,
	})

	const send = async () => {
		if (navigator.share) {
			await navigator.share({ text: message }).catch(() => {})
			return
		}
		await navigator.clipboard.writeText(message)
		showToast(t('employees.copied'))
	}

	return (
		<Page title={t('employees.ready', { name: access.name })} back={AppRoutes.EMPLOYEES}>
			<p className="text-lg">{t('employees.handOver')}</p>
			<dl className="my-5 space-y-4 rounded-control bg-panel p-5">
				<div>
					<dt className="text-muted">{t('account.email')}</dt>
					<dd className="text-lg font-bold break-all">{access.email}</dd>
				</div>
				<div>
					<dt className="text-muted">{t('login.password')}</dt>
					<dd className="text-2xl font-extrabold select-all">{access.password}</dd>
				</div>
			</dl>
			<div className="flex flex-col gap-3">
				<Button big icon="icon-[ph--share-network-bold]" onClick={send}>
					{t('employees.send')}
				</Button>
				<ButtonLink to={AppRoutes.EMPLOYEES} replace look="outline" big>
					{t('employees.finished')}
				</ButtonLink>
			</div>
		</Page>
	)
}

const Form = ({ employee }: { employee?: User }) => {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const me = useSession((state) => state.user)
	const { save, saveNow, saving } = useSave()
	const [access, setAccess] = useState<Access | null>(null)
	const {
		register,
		handleSubmit,
		watch,
		setValue,
		formState: { errors },
	} = useForm({
		resolver: zodResolver(schema),
		defaultValues: {
			name: employee?.name ?? '',
			lastName: employee?.lastName ?? '',
			phone: employee?.phone ?? '',
			email: employee?.email ?? '',
			role: employee?.role ?? 'employee',
		},
	})

	const submit = handleSubmit(async (values) => {
		if (!employee) {
			// The password comes back in the answer, so this one cannot wait in the queue.
			const data = await saveNow<{ temporaryPassword: string }>({
				fn: 'users',
				operation: 'upsertEmployee',
				params: {
					employee: { language: i18n.language, status: true, photoUrl: '', ...values },
				},
			})
			if (data) {
				setAccess({ name: values.name, email: values.email, password: data.temporaryPassword })
			}
			return
		}
		const { ok } = await save(
			{
				fn: 'users',
				operation: 'upsertEmployee',
				params: { employee: { ...employee, ...values } },
			},
			t('form.saved')
		)
		if (ok) navigate(AppRoutes.EMPLOYEES, { replace: true })
	})

	const remove = async () => {
		if (!employee) return
		const sure = await ask({
			title: t('employees.removeQuestion', { name: employee.name }),
			message: t('employees.removeMessage'),
			accept: t('employees.remove'),
			danger: true,
		})
		if (!sure) return
		const { ok } = await save(
			{ fn: 'users', operation: 'updateEmployeeStatus', params: { employeeUuid: employee.uuid } },
			t('form.deleted')
		)
		if (ok) navigate(AppRoutes.EMPLOYEES, { replace: true })
	}

	if (access) return <Welcome access={access} />

	return (
		<Page
			title={employee ? `${employee.name} ${employee.lastName}` : t('employees.add')}
			back={AppRoutes.EMPLOYEES}
			onSubmit={submit}
			footer={<SaveButton busy={saving}>{t('form.save')}</SaveButton>}
		>
			<div className="space-y-6">
				<TextField label={t('account.name')} error={errors.name?.message} {...register('name')} />
				<TextField
					label={t('account.lastName')}
					error={errors.lastName?.message}
					{...register('lastName')}
				/>
				<TextField
					type="tel"
					label={t('account.phone')}
					optional
					error={errors.phone?.message}
					{...register('phone')}
				/>
				<TextField
					type="email"
					inputMode="email"
					autoCapitalize="none"
					label={t('account.email')}
					hint={t('employees.emailHint')}
					error={errors.email?.message}
					{...register('email')}
				/>
				{employee?.uuid !== me?.uuid && (
					<Choice
						label={t('employees.role')}
						name="role"
						columns="grid-cols-1"
						value={watch('role')}
						onChange={(role) => setValue('role', role)}
						options={(['employee', 'owner', 'admin'] as const)
							.filter((role) => role !== 'admin' || me?.role === 'admin')
							.map((value) => ({ value, label: t(`employees.roles.${value}`) }))}
					/>
				)}
				{employee && employee.uuid !== me?.uuid && (
					<Button look="danger" icon="icon-[ph--trash-bold]" onClick={remove}>
						{t('employees.remove')}
					</Button>
				)}
			</div>
		</Page>
	)
}

export default function EmployeeFormPage() {
	const { t } = useTranslation()
	const { employeeUuid } = useParams()
	const employees = useEmployees()
	if (!employeeUuid) return <Form />

	return (
		<LoadedPage title={t('nav.employees')} back={AppRoutes.EMPLOYEES} query={employees}>
			{(all) => {
				const employee = all.find(({ uuid }) => uuid === employeeUuid)
				return employee ? (
					<Form employee={employee} />
				) : (
					<Navigate to={AppRoutes.EMPLOYEES} replace />
				)
			}}
		</LoadedPage>
	)
}
