import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

vi.mock('@/config/firebaseConfig', () => ({ app: {}, auth: {}, functions: {} }))

window.matchMedia ??= vi.fn().mockReturnValue({
	matches: false,
	addEventListener: vi.fn(),
	removeEventListener: vi.fn(),
})
window.scrollTo = vi.fn()

afterEach(() => {
	cleanup()
	localStorage.clear()
})
