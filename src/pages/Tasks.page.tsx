import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AppRoutes } from '@/config/routes'

import { useSession } from '@/store/useSession'

import { useTasks } from '@/api/hooks'

import { MoreFields } from '@/components/fields'
import { Page } from '@/components/Page'
import { TaskList } from '@/components/TaskList'
import { ButtonLink, Choice, Empty, Loaded, Section } from '@/components/ui'

import { today } from '@/lib/format'
import type { Task } from '@/types'

const Groups = ({ tasks }: { tasks: Task[] }) => {
	const { t } = useTranslation()
	const date = today()
	// A task just ticked stays where it was, so a wrong tap can be undone with another.
	const [doneAtFirst] = useState(
		() => new Set(tasks.filter(({ status }) => status === 'done').map(({ uuid }) => uuid))
	)
	const open = tasks
		.filter(({ uuid, status }) => status !== 'archived' && !doneAtFirst.has(uuid))
		.sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
	const day = (task: Task) => task.dueDate?.slice(0, 10) ?? ''
	const groups = [
		{ title: t('tasks.groups.late'), tasks: open.filter((task) => day(task) && day(task) < date) },
		{ title: t('tasks.groups.today'), tasks: open.filter((task) => day(task) === date) },
		{ title: t('tasks.groups.later'), tasks: open.filter((task) => day(task) > date) },
		{ title: t('tasks.groups.noDate'), tasks: open.filter((task) => !day(task)) },
	].filter((group) => group.tasks.length > 0)
	const done = tasks.filter(({ uuid }) => doneAtFirst.has(uuid))

	return (
		<>
			{groups.length === 0 && (
				<Empty icon="icon-[ph--check-square-bold]" title={t('tasks.empty')} />
			)}
			<div className="lg:clear-both lg:grid lg:grid-cols-2 lg:gap-x-12">
				{groups.map((group) => (
					<Section key={group.title} title={group.title} className="mt-6">
						<TaskList tasks={group.tasks} />
					</Section>
				))}
			</div>
			{done.length > 0 && (
				<div className="mt-8">
					<MoreFields title={t('tasks.groups.done', { count: done.length })}>
						<TaskList tasks={done} />
					</MoreFields>
				</div>
			)}
		</>
	)
}

export default function TasksPage() {
	const { t } = useTranslation()
	const uid = useSession(({ user }) => user?.uuid)
	const [whose, setWhose] = useState<'all' | 'mine'>('all')
	const query = useTasks()

	return (
		<Page title={t('tasks.title')} wide>
			<ButtonLink
				to={AppRoutes.ADD_TASK}
				big
				icon="icon-[ph--plus-bold]"
				className="mb-3 w-full lg:float-right lg:w-auto"
			>
				{t('tasks.add')}
			</ButtonLink>
			<Loaded query={query}>
				{(tasks) => (
					<>
						{tasks.some(({ assignedTo }) => assignedTo) && (
							<div className="lg:max-w-sm">
								<Choice
									hideLabel
									label={t('tasks.whose')}
									name="whose"
									value={whose}
									onChange={setWhose}
									options={[
										{ value: 'all', label: t('tasks.all') },
										{ value: 'mine', label: t('tasks.mine') },
									]}
								/>
							</div>
						)}
						<Groups
							key={whose}
							tasks={whose === 'all' ? tasks : tasks.filter(({ assignedTo }) => assignedTo === uid)}
						/>
					</>
				)}
			</Loaded>
		</Page>
	)
}
