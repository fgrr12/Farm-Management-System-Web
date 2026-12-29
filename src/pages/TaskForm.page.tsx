import { zodResolver } from '@hookform/resolvers/zod'
import clsx from 'clsx'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'

import { AppRoutes } from '@/config/routes'

import { ask } from '@/store/useUi'

import { useEmployees, useSave, useTasks } from '@/api/hooks'

import { AreaField, SelectField, TextField } from '@/components/fields'
import { LoadedPage, Page, SaveButton } from '@/components/Page'
import { Button, CheckBox, chipClass } from '@/components/ui'

import { addDays, today } from '@/lib/format'
import { required, text } from '@/lib/schema'
import type { Task } from '@/types'

const schema = z.object({
	title: required(100),
	assignedTo: text(),
	dueDate: text(),
	description: text(500),
	important: z.boolean(),
})

const Form = ({ task }: { task?: Task }) => {
	const { t } = useTranslation()
	const navigate = useNavigate()
	const employees = useEmployees().data ?? []
	const { save, saving } = useSave()
	const {
		register,
		handleSubmit,
		watch,
		setValue,
		formState: { errors },
	} = useForm({
		resolver: zodResolver(schema),
		defaultValues: {
			title: task?.title ?? '',
			assignedTo: task?.assignedTo ?? '',
			dueDate: task?.dueDate?.slice(0, 10) ?? (task ? '' : today()),
			description: task?.description ?? '',
			important: task?.priority === 'high' || task?.priority === 'critical',
		},
	})
	const dueDate = watch('dueDate')

	const submit = handleSubmit(async ({ important, ...values }) => {
		const { ok } = await save(
			{
				fn: 'tasks',
				operation: 'upsertTask',
				params: {
					task: {
						status: 'todo',
						speciesUuid: '',
						...task,
						...values,
						assignedTo: values.assignedTo || null,
						dueDate: values.dueDate || null,
						priority: important ? 'high' : 'medium',
					},
				},
			},
			t('tasks.saved')
		)
		if (ok) navigate(AppRoutes.TASKS, { replace: true })
	})

	const remove = async () => {
		if (!task) return
		const sure = await ask({
			title: t('tasks.deleteQuestion'),
			message: task.title,
			accept: t('actions.delete'),
			danger: true,
		})
		if (!sure) return
		const { ok } = await save(
			{ fn: 'tasks', operation: 'deleteTask', params: { taskUuid: task.uuid } },
			t('form.deleted')
		)
		if (ok) navigate(AppRoutes.TASKS, { replace: true })
	}

	return (
		<Page
			title={task ? t('tasks.edit') : t('tasks.add')}
			back={AppRoutes.TASKS}
			onSubmit={submit}
			footer={<SaveButton busy={saving}>{t('tasks.save')}</SaveButton>}
		>
			<div className="space-y-6">
				<TextField
					label={t('tasks.what')}
					placeholder={t('tasks.whatExample')}
					autoFocus={!task}
					error={errors.title?.message}
					{...register('title')}
				/>
				<SelectField label={t('tasks.who')} {...register('assignedTo')}>
					<option value="">{t('tasks.anyone')}</option>
					{employees.map(({ uuid, name, lastName }) => (
						<option key={uuid} value={uuid}>
							{name} {lastName}
						</option>
					))}
				</SelectField>
				<div>
					<TextField type="date" label={t('tasks.when')} optional {...register('dueDate')} />
					<div className="mt-2.5 flex flex-wrap gap-2">
						{[
							{ label: t('dates.today'), value: today() },
							{ label: t('dates.tomorrow'), value: addDays(today(), 1) },
							{ label: t('tasks.noDate'), value: '' },
						].map(({ label, value }) => (
							<button
								key={label}
								type="button"
								aria-pressed={dueDate === value}
								onClick={() => setValue('dueDate', value)}
								className={clsx(chipClass(dueDate === value), 'px-4')}
							>
								{label}
							</button>
						))}
					</div>
				</div>
				<CheckBox
					checked={watch('important')}
					onChange={(important) => setValue('important', important)}
				>
					<span className="font-bold">{t('tasks.isImportant')}</span>
				</CheckBox>
				<AreaField
					label={t('form.notes')}
					optional
					error={errors.description?.message}
					{...register('description')}
				/>
				{task && (
					<Button look="danger" icon="icon-[ph--trash-bold]" onClick={remove}>
						{t('tasks.delete')}
					</Button>
				)}
			</div>
		</Page>
	)
}

export default function TaskFormPage() {
	const { t } = useTranslation()
	const { taskUuid } = useParams()
	const tasks = useTasks()
	if (!taskUuid) return <Form />

	return (
		<LoadedPage title={t('tasks.edit')} back={AppRoutes.TASKS} query={tasks}>
			{(all) => {
				const task = all.find(({ uuid }) => uuid === taskUuid)
				return task ? <Form task={task} /> : <Navigate to={AppRoutes.TASKS} replace />
			}}
		</LoadedPage>
	)
}
