import '@/index.css'
import './i18n'

import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { onlineManager } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import { queryClient } from '@/api/client'
import { watchSession } from '@/api/session'

import { Crash } from '@/components/Crash'

import { applyTheme } from '@/lib/useTheme'
import { App } from './App'

applyTheme()
// React Query believes it is online until the browser says otherwise, even when opened in a dead zone.
onlineManager.setOnline(navigator.onLine)
watchSession()

const persister = createAsyncStoragePersister({ storage: window.localStorage, key: 'farm-data' })

ReactDOM.createRoot(document.getElementById('root')!).render(
	<Crash>
		<PersistQueryClientProvider
			client={queryClient}
			persistOptions={{ persister, buster: '1', maxAge: 30 * 24 * 60 * 60 * 1000 }}
			onSuccess={() => queryClient.resumePausedMutations()}
		>
			<BrowserRouter>
				<App />
			</BrowserRouter>
		</PersistQueryClientProvider>
	</Crash>
)
