import { Component, type ReactNode } from 'react'

import i18n from '@/i18n'
import { Button, Empty } from './ui'

/** The last net: something broke while drawing. Says so and offers the way back in. */
export class Crash extends Component<{ children: ReactNode }, { failed: boolean }> {
	state = { failed: false }

	static getDerivedStateFromError() {
		return { failed: true }
	}

	componentDidCatch(error: unknown) {
		console.error('The screen crashed:', error)
	}

	render() {
		if (!this.state.failed) return this.props.children
		return (
			<Empty icon="icon-[ph--warning-circle-bold]" title={i18n.t('app.crash')}>
				<Button onClick={() => location.assign('/')}>{i18n.t('app.reopen')}</Button>
			</Empty>
		)
	}
}
