const MAX_SIDE = 900

/**
 * Shrinks a phone photo (4–8 MB) to a JPEG of ~100 KB and returns it as bare base64, the way the
 * animal document stores it. Firestore refuses documents over 1 MB.
 */
export const shrinkPhoto = async (file: File): Promise<string> => {
	const bitmap = await createImageBitmap(file)
	const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
	const canvas = document.createElement('canvas')
	canvas.width = Math.round(bitmap.width * scale)
	canvas.height = Math.round(bitmap.height * scale)
	canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
	bitmap.close()
	return canvas.toDataURL('image/jpeg', 0.75).split(',')[1]
}

export const photoUrl = (picture: string): string =>
	/^(data:|https?:)/.test(picture) ? picture : `data:image/jpeg;base64,${picture}`
