import { zodResolver } from '@hookform/resolvers/zod'
import { FirebaseError } from 'firebase/app'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { AppRoutes } from '@/config/routes'

import { useSession } from '@/store/useSession'
import { ask, showToast } from '@/store/useUi'

import { errorMessage, isNoSignal, queryClient } from '@/api/client'
import { useSave } from '@/api/hooks'
import { changePassword, hasPassword, logOut } from '@/api/session'

import { TextField } from '@/components/fields'
import { Page } from '@/components/Page'
import { Button, Choice, Section } from '@/components/ui'

import i18n from '@/i18n'
import { required, text } from '@/lib/schema'
import { useTheme } from '@/lib/useTheme'
import type { Language, User } from '@/types'
import { PushButton } from './Notices.page'

const profileSchema = z.object({ name: required(50), lastName: required(50), phone: text(20) })

const Profile = ({ user }: { user: User }) => {
	const { t } = useTranslation()
	const { save, saving } = useSave()
	const {
		register,
		handleSubmit,
		formState: { errors, isDirty },
		reset,
	} = useForm({
		resolver: zodResolver(profileSchema),
		defaultValues: { name: user.name, lastName: user.lastName, phone: user.phone ?? '' },
	})

	const submit = handleSubmit(async (userData) => {
		const { ok } = await save(
			{ fn: 'auth', operation: 'updateUserProfile', params: { userData } },
			t('form.saved')
		)
		if (!ok) return
		useSession.getState().setUser({ ...user, ...userData })
		reset(userData)
	})

	return (
		<form noValidate onSubmit={submit} className="space-y-5">
			<TextField
				label={t('account.name')}
				autoComplete="given-name"
				error={errors.name?.message}
				{...register('name')}
			/>
			<TextField
				label={t('account.lastName')}
				autoComplete="family-name"
				error={errors.lastName?.message}
				{...register('lastName')}
			/>
			<TextField
				type="tel"
				label={t('account.phone')}
				autoComplete="tel"
				optional
				error={errors.phone?.message}
				{...register('phone')}
			/>
			<p className="text-muted">
				{t('account.email')}: <strong className="break-all text-ink">{user.email}</strong>
			</p>
			{isDirty && (
				<Button type="submit" big busy={saving} className="w-full">
					{t('form.save')}
				</Button>
			)}
		</form>
	)
}

const Password = () => {
	const { t } = useTranslation()
	const [open, setOpen] = useState(false)
	const [current, setCurrent] = useState('')
	const [next, setNext] = useState('')
	const [error, setError] = useState<{ current?: string; next?: string }>({})
	const [busy, setBusy] = useState(false)

	const submit = async () => {
		if (next.length < 8) {
			setError({ next: 'account.shortPassword' })
			return
		}
		setBusy(true)
		setError({})
		try {
			await changePassword(current, next)
			showToast(t('account.passwordChanged'))
			setOpen(false)
			setCurrent('')
			setNext('')
		} catch (failure) {
			if (isNoSignal(failure)) showToast(t('errors.noSignal'), 'bad')
			else if (failure instanceof FirebaseError && /password|credential/.test(failure.code)) {
				setError({ current: 'account.wrongPassword' })
			} else showToast(errorMessage(failure), 'bad')
		} finally {
			setBusy(false)
		}
	}

	if (!open) {
		return (
			<Button
				look="outline"
				icon="icon-[ph--key-bold]"
				className="w-full"
				onClick={() => setOpen(true)}
			>
				{t('account.changePassword')}
			</Button>
		)
	}

	return (
		<form
			noValidate
			className="space-y-5"
			onSubmit={(event) => {
				event.preventDefault()
				submit()
			}}
		>
			<TextField
				type="password"
				autoComplete="current-password"
				label={t('account.currentPassword')}
				value={current}
				onChange={(event) => setCurrent(event.target.value)}
				error={error.current}
			/>
			<TextField
				type="password"
				autoComplete="new-password"
				label={t('account.newPassword')}
				hint={t('account.passwordHint')}
				value={next}
				onChange={(event) => setNext(event.target.value)}
				error={error.next}
			/>
			<div className="flex gap-3">
				<Button type="submit" busy={busy} className="flex-1">
					{t('form.save')}
				</Button>
				<Button look="outline" onClick={() => setOpen(false)}>
					{t('actions.cancel')}
				</Button>
			</div>
		</form>
	)
}

export default function AccountPage() {
	const { t } = useTranslation()
	const user = useSession((state) => state.user)!
	const { theme, setTheme } = useTheme()
	const { save } = useSave()

	const setLanguage = async (language: Language) => {
		await i18n.changeLanguage(language)
		useSession.getState().setUser({ ...user, language })
		await save({
			fn: 'auth',
			operation: 'updateUserProfile',
			params: { userData: { language } },
		})
	}

	const leave = async () => {
		// Signing out clears the phone, and with it whatever is still waiting for signal.
		const waiting = queryClient
			.getMutationCache()
			.getAll()
			.filter(({ state }) => state.isPaused).length
		const sure = await ask({
			title: t('account.logOutQuestion'),
			message: waiting ? t('account.logOutWaiting', { count: waiting }) : undefined,
			accept: t('account.logOut'),
			danger: waiting > 0,
		})
		if (sure) await logOut()
	}

	return (
		<Page title={t('nav.account')} subtitle={t(`role.${user.role}`)} back={AppRoutes.MORE}>
			<Profile user={user} />
			<Section title={t('account.phoneSettings')}>
				<div className="space-y-6">
					<Choice
						label={t('account.language')}
						name="language"
						value={i18n.language as Language}
						onChange={setLanguage}
						options={[
							{ value: 'spa', label: 'Español' },
							{ value: 'eng', label: 'English' },
						]}
					/>
					<Choice
						label={t('account.screen')}
						name="theme"
						columns="grid-cols-1 sm:grid-cols-3"
						value={theme}
						onChange={setTheme}
						options={[
							{ value: 'light', label: t('account.light'), icon: 'icon-[ph--sun-bold]' },
							{ value: 'dark', label: t('account.dark'), icon: 'icon-[ph--moon-bold]' },
							{ value: 'auto', label: t('account.auto'), icon: 'icon-[ph--device-mobile-bold]' },
						]}
					/>
					<PushButton />
				</div>
			</Section>
			<Section title={t('account.access')}>
				<div className="space-y-3">
					{hasPassword() && <Password />}
					<Button look="outline" icon="icon-[ph--sign-out-bold]" className="w-full" onClick={leave}>
						{t('account.logOut')}
					</Button>
				</div>
			</Section>
		</Page>
	)
}
