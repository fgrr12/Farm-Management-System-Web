import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { generatePath, Link } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { queryClient } from '@/api/client'
import { useEmployees, useSave } from '@/api/hooks'

import { capitalize, friendlyDate, today } from '@/lib/format'
import type { Task, TodaySummary } from '@/types'
import { CheckBox, Icon } from './ui'

/** Ticks the task on screen at once, also without signal; the next read brings the truth. */
const tick = (taskUuid: string, status: Task['status']) => {
	const update = (tasks: Task[]) =>
		tasks.map((task) => (task.uuid === taskUuid ? { ...task, status } : task))
	queryClient.setQueriesData<Task[]>({ queryKey: ['tasks'] }, (tasks) => tasks && update(tasks))
	queryClient.setQueriesData<TodaySummary>(
		{ queryKey: ['dashboard'] },
		(summary) => summary && { ...summary, tasks: update(summary.tasks) }
	)
}

export const TaskList = ({ tasks }: { tasks: Task[] }) => {
	const { t } = useTranslation()
	const { save } = useSave()
	const employees = useEmployees().data

	const whenText = ({ dueDate, status }: Task) => {
		if (!dueDate || status === 'done') return null
		const late = dayjs(today()).diff(dueDate.slice(0, 10), 'day')
		return late > 0
			? { text: t('tasks.late', { count: late }), late: true }
			: { text: capitalize(friendlyDate(dueDate.slice(0, 10))), late: false }
	}

	const toggle = async (task: Task, done: boolean) => {
		const status = done ? 'done' : 'todo'
		tick(task.uuid, status)
		const { ok } = await save(
			{ fn: 'tasks', operation: 'updateTaskStatus', params: { taskUuid: task.uuid, status } },
			done ? t('tasks.doneToast') : t('tasks.undoneToast'),
			// On the first screen a finished task leaves the list: this is the way back.
			done ? () => toggle(task, false) : undefined
		)
		if (!ok) tick(task.uuid, task.status)
	}

	return (
		<ul className="rows">
			{tasks.map((task) => {
				const when = whenText(task)
				const who = employees?.find(({ uuid }) => uuid === task.assignedTo)?.name
				const done = task.status === 'done'
				return (
					<li key={task.uuid} className="flex items-center">
						<CheckBox
							checked={done}
							onChange={(checked) => toggle(task, checked)}
							label={t('tasks.tick', { title: task.title })}
						/>
						<Link
							to={generatePath(AppRoutes.EDIT_TASK, { taskUuid: task.uuid })}
							className="flex min-h-[74px] min-w-0 flex-1 items-center gap-3.5 py-2 hover:bg-panel"
						>
							<span className="min-w-0 flex-1">
								<span className={done ? 'text-muted line-through' : 'font-bold'}>{task.title}</span>
								{(when || who || ['high', 'critical'].includes(task.priority)) && !done && (
									<span className="block text-[0.94rem] text-muted">
										{when && (
											<span className={when.late ? 'font-bold text-bad' : ''}>{when.text}</span>
										)}
										{when && who && ' · '}
										{who}
										{['high', 'critical'].includes(task.priority) && (
											<strong className="text-ink">
												{(when || who) && ' · '}
												{t('tasks.important')}
											</strong>
										)}
									</span>
								)}
							</span>
							<Icon icon="icon-[ph--caret-right-bold]" className="size-5" />
						</Link>
					</li>
				)
			})}
		</ul>
	)
}
