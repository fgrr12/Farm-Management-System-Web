import { FirebaseError } from 'firebase/app'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router-dom'

import { AppRoutes } from '@/config/routes'

import { useSession } from '@/store/useSession'
import { useUi } from '@/store/useUi'

import { isNoSignal } from '@/api/client'
import { sendPasswordEmail, signInWithEmail, signInWithGoogle } from '@/api/session'

import { EarTag } from '@/components/EarTag'
import { TextField } from '@/components/fields'
import { Button, Icon } from '@/components/ui'

type Problem =
	'errors.noSignal' | 'errors.unexpected' | 'login.wrong' | 'login.tooMany' | 'login.notInvited'

const problemOf = (error: unknown): Problem | null => {
	if (isNoSignal(error)) return 'errors.noSignal'
	const code = error instanceof FirebaseError ? error.code : ''
	if (/popup-closed|cancelled-popup/.test(code)) return null
	if (
		/(wrong|missing)-password|user-not-found|invalid-credential|(invalid|missing)-email/.test(code)
	) {
		return 'login.wrong'
	}
	return code === 'auth/too-many-requests' ? 'login.tooMany' : 'errors.unexpected'
}

export default function LoginPage() {
	const { t } = useTranslation()
	const { state } = useLocation()
	const user = useSession((session) => session.user)
	const loginError = useUi((ui) => ui.loginError)
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [visible, setVisible] = useState(false)
	const [problem, setProblem] = useState<Problem | null>(null)
	const [busy, setBusy] = useState(false)
	const [forgot, setForgot] = useState(false)
	const [sent, setSent] = useState(false)
	const shown = problem ?? loginError

	useEffect(() => {
		document.title = `${t('login.title')} · ${t('app.name')}`
	}, [t])

	// Signed in with Firebase, but the profile has not arrived yet.
	useEffect(() => {
		if (loginError) setBusy(false)
	}, [loginError])

	if (user) return <Navigate to={state?.from ?? AppRoutes.TODAY} replace />

	const attempt = async (enter: () => Promise<unknown>) => {
		setBusy(true)
		setProblem(null)
		useUi.setState({ loginError: null })
		try {
			await enter()
		} catch (error) {
			setProblem(problemOf(error))
			setBusy(false)
		}
	}

	const recover = async () => {
		setBusy(true)
		setProblem(null)
		try {
			await sendPasswordEmail(email.trim())
			setSent(true)
		} catch (error) {
			const found = problemOf(error)
			// Never say whether an address has an account.
			if (found === 'login.wrong') setSent(true)
			else setProblem(found)
		} finally {
			setBusy(false)
		}
	}

	const notice = shown && (
		<p role="alert" className="flex items-start gap-2.5 font-bold text-bad">
			<Icon icon="icon-[ph--warning-circle-bold]" />
			{t(shown)}
		</p>
	)

	return (
		<div className="min-h-dvh lg:grid lg:grid-cols-2">
			<header className="flex items-end gap-4 bg-header px-6 pt-[max(40px,env(safe-area-inset-top))] pb-7 text-on-header lg:flex-col lg:items-start lg:justify-center lg:gap-6 lg:p-16">
				<div className="flex rounded-2xl bg-tag-ink p-3.5 lg:p-6">
					<EarTag number="101" size={76} />
				</div>
				<div>
					<h1 className="text-4xl leading-none font-extrabold lg:text-6xl">{t('app.name')}</h1>
					<p className="mt-1.5 text-lg font-medium lg:text-2xl">{t('app.tagline')}</p>
				</div>
			</header>

			<main className="mx-auto w-full max-w-md px-6 py-8 lg:self-center">
				{forgot ? (
					sent ? (
						<div className="space-y-5">
							<h2 className="text-2xl font-extrabold">{t('login.sentTitle')}</h2>
							<p className="text-lg">{t('login.sent', { email })}</p>
							<Button
								big
								className="w-full"
								onClick={() => {
									setForgot(false)
									setSent(false)
								}}
							>
								{t('login.backToLogin')}
							</Button>
						</div>
					) : (
						<form
							noValidate
							className="space-y-5"
							onSubmit={(event) => {
								event.preventDefault()
								recover()
							}}
						>
							<h2 className="text-2xl font-extrabold">{t('login.forgot')}</h2>
							<p>{t('login.forgotHelp')}</p>
							<TextField
								type="email"
								inputMode="email"
								autoComplete="email"
								autoCapitalize="none"
								label={t('account.email')}
								value={email}
								onChange={(event) => setEmail(event.target.value)}
							/>
							{notice}
							<Button type="submit" big busy={busy} disabled={!email.trim()} className="w-full">
								{t('login.send')}
							</Button>
							<Button look="plain" className="w-full" onClick={() => setForgot(false)}>
								{t('login.backToLogin')}
							</Button>
						</form>
					)
				) : (
					<form
						noValidate
						className="space-y-5"
						onSubmit={(event) => {
							event.preventDefault()
							attempt(() => signInWithEmail(email.trim(), password))
						}}
					>
						<h2 className="text-2xl font-extrabold">{t('login.title')}</h2>
						<TextField
							type="email"
							inputMode="email"
							autoComplete="username"
							autoCapitalize="none"
							label={t('account.email')}
							value={email}
							onChange={(event) => setEmail(event.target.value)}
						/>
						<div>
							<TextField
								type={visible ? 'text' : 'password'}
								autoComplete="current-password"
								autoCapitalize="none"
								label={t('login.password')}
								value={password}
								onChange={(event) => setPassword(event.target.value)}
							/>
							<button
								type="button"
								aria-pressed={visible}
								className="mt-1 -ml-2 inline-flex min-h-12 items-center gap-2 rounded-lg px-2 font-bold hover:bg-panel"
								onClick={() => setVisible(!visible)}
							>
								<Icon icon={visible ? 'icon-[ph--eye-slash-bold]' : 'icon-[ph--eye-bold]'} />
								{visible ? t('login.hide') : t('login.show')}
							</button>
						</div>
						{notice}
						<Button type="submit" big busy={busy} className="w-full">
							{t('login.enter')}
						</Button>
						<Button
							look="outline"
							big
							icon="icon-[ph--google-logo-bold]"
							disabled={busy}
							className="w-full"
							onClick={() => attempt(signInWithGoogle)}
						>
							{t('login.google')}
						</Button>
						<Button look="plain" className="w-full" onClick={() => setForgot(true)}>
							{t('login.forgot')}
						</Button>
					</form>
				)}
			</main>
		</div>
	)
}
