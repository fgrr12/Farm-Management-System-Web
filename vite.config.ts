import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	resolve: { alias: { '@': `${import.meta.dirname}/src` } },
	test: {
		environment: 'jsdom',
		setupFiles: ['./src/tests/setup.ts'],
		include: ['src/**/*.test.{ts,tsx}'],
	},
	plugins: [
		tailwindcss(),
		react(),
		VitePWA({
			// The app asks before updating (see Messages.tsx).
			registerType: 'prompt',
			strategies: 'injectManifest',
			srcDir: 'src',
			filename: 'sw.ts',
			includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
			manifest: {
				name: 'Cattle',
				short_name: 'Cattle',
				description: 'El cuaderno de la finca: animales, ordeño, salud y tareas.',
				lang: 'es',
				theme_color: '#ffcc14',
				background_color: '#15171a',
				display: 'standalone',
				scope: '/',
				start_url: '/',
				categories: ['productivity', 'business'],
				icons: [
					{ src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
					{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
					{ src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
					{
						src: 'maskable-icon-512x512.png',
						sizes: '512x512',
						type: 'image/png',
						purpose: 'maskable',
					},
				],
			},
			injectManifest: { globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'] },
		}),
	],
	build: {
		rolldownOptions: {
			output: {
				// Libraries change less often than the app: kept apart, an update downloads little.
				manualChunks: (id) => {
					if (/node_modules\/(@firebase|firebase)\//.test(id)) return 'firebase'
					if (id.includes('node_modules')) return 'vendor'
				},
			},
		},
	},
})
