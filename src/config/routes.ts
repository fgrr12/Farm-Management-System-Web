/** Every screen of the app. `:x` segments are filled with react-router's `generatePath`. */
export const AppRoutes = {
	LOGIN: '/login',

	TODAY: '/',
	MILKING: '/milking',
	MILK: '/milk',
	SICK: '/sick',
	HEALTH_ROUND: '/health-round',
	NOTIFICATIONS: '/notifications',
	MORE: '/more',

	ANIMALS: '/animals',
	ANIMAL: '/animals/:animalUuid',
	ADD_ANIMAL: '/animals/add-animal',
	EDIT_ANIMAL: '/animals/:animalUuid/edit-animal',
	LEAVE_FARM: '/animals/:animalUuid/leave',
	ADD_HEALTH_RECORD: '/animals/:animalUuid/add-health-record',
	EDIT_HEALTH_RECORD: '/animals/:animalUuid/edit-health-record/:recordUuid',
	EDIT_MILK_RECORD: '/animals/:animalUuid/edit-production-record/:recordUuid',
	HEALTH_HISTORY: '/animals/:animalUuid/health',
	MILK_HISTORY: '/animals/:animalUuid/milk',
	CALVES: '/animals/:animalUuid/calves',
	FAMILY: '/animals/:animalUuid/related-animals',

	TASKS: '/tasks',
	ADD_TASK: '/tasks/add-task',
	EDIT_TASK: '/tasks/:taskUuid',

	CALENDAR: '/calendar',
	ADD_EVENT: '/calendar/add-event',
	EDIT_EVENT: '/calendar/:eventUuid',

	EMPLOYEES: '/employees',
	ADD_EMPLOYEE: '/employees/add-employee',
	EDIT_EMPLOYEE: '/employees/:employeeUuid/edit-employee',

	FARM: '/farm',
	FARMS: '/farms',
	SPECIES: '/my-species',
	TAX_DETAILS: '/tax-details',
	ACCOUNT: '/my-account',
} as const
