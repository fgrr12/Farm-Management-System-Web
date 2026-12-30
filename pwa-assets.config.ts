import { defineConfig } from '@vite-pwa/assets-generator/config'

/** What a phone may cut around the tag, in the black of the bars. */
const onBlack = { background: '#15171a', fit: 'contain' } as const

// Everything comes from public/icon.svg, except badge.png: Android paints that one in a single colour.
export default defineConfig({
	preset: {
		transparent: { sizes: [192, 512], favicons: [[48, 'favicon.ico']], padding: 0 },
		maskable: { sizes: [512], padding: 0.36, resizeOptions: onBlack },
		apple: { sizes: [180], padding: 0.26, resizeOptions: onBlack },
		assetName: (type, { width }) =>
			`icon-${type === 'transparent' ? '' : `${type}-`}${typeof width === 'number' ? width : ''}.png`,
	},
	images: ['public/icon.svg'],
})
