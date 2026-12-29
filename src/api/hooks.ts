import { onlineManager, useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { useSession } from '@/store/useSession'
import { showToast } from '@/store/useUi'

import type {
	Animal,
	AnimalDetails,
	CalendarEvent,
	DailyMilk,
	Farm,
	FarmData,
	MilkingRow,
	MilkRecord,
	PublicAnimal,
	Session,
	Task,
	TodaySummary,
	User,
} from '@/types'
import { awaited, type Call, call, errorMessage, queryClient } from './client'

const useApi = <T>(
	fn: string,
	operation: string,
	params?: Record<string, unknown>,
	enabled = true
) => {
	const farmUuid = useSession((state) => state.farmUuid)
	return useQuery({
		queryKey: [fn, operation, farmUuid, params],
		queryFn: () => call<T>({ fn, operation, params }),
		enabled,
	})
}

export const useToday = (date: string) => useApi<TodaySummary>('dashboard', 'getToday', { date })
export const useAnimals = () => useApi<Animal[]>('animals', 'getAnimalsByFarm')
export const useAnimal = (animalUuid = '') =>
	useApi<AnimalDetails>('animals', 'loadAnimalWithDetails', { animalUuid }, animalUuid !== '')
/** Every milking of a cow, for whoever wants to see further back than her page goes. */
export const useMilkRecords = (animalUuid: string, enabled: boolean) =>
	useApi<MilkRecord[]>('production', 'getProductionRecords', { animalUuid }, enabled)
export const usePublicAnimal = (animalUuid = '') =>
	useApi<PublicAnimal>('animals', 'getPublicAnimalProfile', { animalUuid })
export const useMilking = (date: string, session: Session) =>
	useApi<MilkingRow[]>('production', 'getMilking', { date, session })
export const useDailyMilk = (startDate: string, endDate: string) =>
	useApi<DailyMilk[]>('production', 'getDailyMilk', { startDate, endDate })
export const useTasks = () => useApi<Task[]>('tasks', 'getTasks')
export const useEvents = (startDate: string, endDate: string) =>
	useApi<CalendarEvent[]>('calendar', 'getCalendarEvents', { startDate, endDate })
export const useEvent = (eventUuid = '') =>
	useApi<CalendarEvent>('calendar', 'getCalendarEventByUuid', { eventUuid }, eventUuid !== '')
export const useEmployees = () => useApi<User[]>('users', 'getEmployees')
export const useAllFarms = (enabled: boolean) =>
	useApi<Farm[]>('farms', 'getAllFarms', undefined, enabled)

export const useFarm = () => {
	const farmUuid = useSession((state) => state.farmUuid)
	return useApi<FarmData>('farms', 'loadFarmBulkData', { farmUuid }, farmUuid !== null)
}

/** Shows an animal as it was left here, when what was written has to wait for signal. */
export const keepAnimal = (changes: Partial<Animal> & Pick<Animal, 'uuid'>) => {
	const { farmUuid } = useSession.getState()
	queryClient.setQueryData<Animal[]>(
		['animals', 'getAnimalsByFarm', farmUuid, undefined],
		(herd = []) =>
			herd.some(({ uuid }) => uuid === changes.uuid)
				? herd.map((animal) => (animal.uuid === changes.uuid ? { ...animal, ...changes } : animal))
				: [...herd, changes as Animal]
	)
	queryClient.setQueryData<AnimalDetails>(
		['animals', 'loadAnimalWithDetails', farmUuid, { animalUuid: changes.uuid }],
		// One this phone never opened stays unknown; one just added has nothing else yet.
		(known) =>
			known
				? { ...known, ...changes }
				: changes.animalId
					? { ...(changes as Animal), healthRecords: [], productionRecords: [], expected: [] }
					: undefined
	)
}

/** Resolves when the signal goes, so whoever waits for an answer stops waiting. */
const signalLost = (signal: AbortSignal) =>
	new Promise<'lost'>((resolve) => {
		const stop = onlineManager.subscribe((online) => {
			if (!online) resolve('lost')
		})
		signal.addEventListener('abort', stop)
	})

/**
 * Sends one write. With no signal it is queued on the phone and counts as saved: the person is
 * told, and goes on working. `ok: false` means it failed and they were told why.
 * `undo` puts a button for it in the message. `saveNow` is for the few whose answer is needed to go on: those are never queued.
 */
export const useSave = () => {
	const { t } = useTranslation()
	const { mutate, mutateAsync, isPending, isPaused } = useMutation<unknown, Error, Call>({
		mutationKey: ['api'],
	})
	const now = useMutation<unknown, Error, Call>({
		mutationFn: call,
		networkMode: 'always',
		onSuccess: () => queryClient.invalidateQueries(),
		onError: (error) => showToast(errorMessage(error), 'bad'),
	})

	const save = async <T = unknown>(
		write: Call,
		message?: string,
		undo?: () => void
	): Promise<{ ok: boolean; queued?: boolean; data?: T }> => {
		const requestId = crypto.randomUUID()
		const { farmUuid } = useSession.getState()
		// The farm it was written for, even if another one is on screen when it goes out.
		const request = {
			...write,
			params: { ...(farmUuid && { farmUuid }), ...write.params },
			requestId,
		}
		if (!onlineManager.isOnline()) {
			mutate(request)
			showToast(t('offline.queued'), 'ok', undo)
			return { ok: true, queued: true }
		}
		const waiting = new AbortController()
		awaited.add(requestId)
		try {
			const data = await Promise.race([mutateAsync(request), signalLost(waiting.signal)])
			if (data === 'lost') {
				showToast(t('offline.queued'), 'ok', undo)
				return { ok: true, queued: true }
			}
			if (message) showToast(message, 'ok', undo)
			return { ok: true, data: data as T }
		} catch {
			return { ok: false }
		} finally {
			waiting.abort()
			awaited.delete(requestId)
		}
	}

	const saveNow = async <T>(request: Call): Promise<T | undefined> => {
		try {
			return (await now.mutateAsync(request)) as T
		} catch {
			return undefined
		}
	}

	return { save, saveNow, saving: (isPending && !isPaused) || now.isPending }
}
