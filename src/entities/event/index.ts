export { createEventApi } from "./api/create-event-api";
export { deleteEventApi } from "./api/delete-event-api";
export {
	attachEventFileApi,
	detachEventFileApi,
	uploadEventFileApi,
} from "./api/event-files-api";
export { getEventApi } from "./api/get-event-api";
export type { ListEventsParams } from "./api/list-events-api";
export { listEventsApi } from "./api/list-events-api";
export { updateEventApi } from "./api/update-event-api";

export {
	addDays,
	browserTimeZone,
	fromDayKey,
	toDayKey,
	todayKey,
} from "./lib/dates";
export {
	EVENT_STATUS_LABELS,
	EVENT_STATUSES,
	eventMapUrl,
	formatDayBadge,
	formatDayMonth,
	formatEventTime,
	formatEventWhen,
	formatMonth,
	needsAttendanceMark,
} from "./lib/format";

export type {
	CreateEventDTO,
	EventFieldsDTO,
	UpdateEventDTO,
} from "./model/event.dto";
export type {
	EventDetails,
	EventFile,
	EventItem,
	EventPage,
	EventStatus,
} from "./model/event.type";

export {
	eventKeys,
	useEvent,
	useEventList,
	useEventMutations,
	useEventRange,
} from "./store/useEventStore";
