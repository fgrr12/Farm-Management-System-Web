import dayjs from 'dayjs'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { generatePath } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { showToast, useUi } from '@/store/useUi'

import { call } from '@/api/client'
import { canPush, enablePush } from '@/api/notices'

import { Page } from '@/components/Page'
import { Button, ButtonLink, Empty } from '@/components/ui'

import { capitalize, friendlyDate } from '@/lib/format'
import type { Notice } from '@/types'

export const PushButton = () => {
	const { t } = useTranslation()
	const [permission, setPermission] = useState(() =>
		canPush() ? Notification.permission : 'unsupported'
	)
	const [busy, setBusy] = useState(false)

	if (permission === 'granted' || permission === 'unsupported') return null
	if (permission === 'denied') return <p className="text-muted">{t('notices.blocked')}</p>

	const enable = async () => {
		setBusy(true)
		try {
			if (await enablePush()) showToast(t('notices.enabled'))
		} catch (error) {
			console.error('Could not enable notices:', error)
			showToast(t('errors.unexpected'), 'bad')
		} finally {
			setPermission(Notification.permission)
			setBusy(false)
		}
	}

	return (
		<Button
			look="outline"
			icon="icon-[ph--bell-ringing-bold]"
			busy={busy}
			className="w-full"
			onClick={enable}
		>
			{t('notices.enable')}
		</Button>
	)
}

const mark = (operation: 'markNotificationAsRead' | 'markNotificationAsDismissed', uuid: string) =>
	// The live list confirms it. If it fails the notice simply stays as it was.
	call({ fn: 'notifications', operation, params: { notificationUuid: uuid } }).catch(console.error)

/** Where a notice leads. */
const linkOf = ({ relatedType, relatedId = '' }: Notice) => {
	if (relatedType === 'production') return { to: AppRoutes.MILK, label: 'notices.seeMilk' } as const
	if (!relatedId) return null
	if (relatedType === 'animal') {
		return {
			to: generatePath(AppRoutes.ANIMAL, { animalUuid: relatedId }),
			label: 'calendar.seeAnimal',
		} as const
	}
	if (relatedType === 'task') {
		return {
			to: generatePath(AppRoutes.EDIT_TASK, { taskUuid: relatedId }),
			label: 'notices.seeTask',
		} as const
	}
	if (relatedType === 'calendar_event') {
		return {
			to: generatePath(AppRoutes.EDIT_EVENT, { eventUuid: relatedId }),
			label: 'notices.seeDate',
		} as const
	}
	return null
}

const Item = ({ notice }: { notice: Notice }) => {
	const { t } = useTranslation()
	const link = linkOf(notice)
	return (
		<li className="py-4">
			<h2 className="flex items-center gap-2 text-lg leading-tight font-bold">
				{!notice.read && (
					<span className="size-3 shrink-0 rounded-full bg-bad">
						<span className="sr-only">{t('notices.new')}</span>
					</span>
				)}
				{notice.title}
			</h2>
			<p className="mt-0.5">{notice.message}</p>
			<p className="mt-0.5 text-[0.94rem] text-muted">
				{capitalize(friendlyDate(notice.createdAt))} · {dayjs(notice.createdAt).format('HH:mm')}
			</p>
			<div className="mt-2 flex flex-wrap gap-2.5">
				{link && (
					<ButtonLink
						look="outline"
						className="!min-h-12"
						to={link.to}
						onClick={() => mark('markNotificationAsRead', notice.uuid)}
					>
						{t(link.label)}
					</ButtonLink>
				)}
				{!notice.read && (
					<Button
						look="plain"
						className="!min-h-12"
						onClick={() => mark('markNotificationAsRead', notice.uuid)}
					>
						{t('notices.markRead')}
					</Button>
				)}
				<Button
					look="plain"
					className="!min-h-12"
					aria-label={t('notices.remove', { title: notice.title })}
					onClick={() => mark('markNotificationAsDismissed', notice.uuid)}
				>
					{t('actions.remove')}
				</Button>
			</div>
		</li>
	)
}

export default function NoticesPage() {
	const { t } = useTranslation()
	const notices = useUi((state) => state.notices)
	const unread = notices.filter(({ read }) => !read)

	return (
		<Page title={t('notices.title')} back={AppRoutes.TODAY}>
			<PushButton />
			{unread.length > 1 && (
				<Button
					look="outline"
					icon="icon-[ph--checks-bold]"
					className="mt-3 w-full"
					onClick={() => {
						for (const { uuid } of unread) mark('markNotificationAsRead', uuid)
					}}
				>
					{t('notices.markAllRead')}
				</Button>
			)}
			{notices.length === 0 ? (
				<Empty icon="icon-[ph--bell-bold]" title={t('notices.empty')} />
			) : (
				<ul className="rows">
					{notices.map((notice) => (
						<Item key={notice.uuid} notice={notice} />
					))}
				</ul>
			)}
		</Page>
	)
}
