import type { EventStatus } from "./event.type";

export interface EventFieldsDTO {
	title: string;
	startsOn: string;
	endsOn: string;
	/** null — на весь день */
	startTime: string | null;
	endTime: string | null;
	timeZone: string;
	place: string;
	placeUrl: string;
	status: EventStatus;
}

export type CreateEventDTO = EventFieldsDTO & {
	note?: string;
	reminders?: number[];
};

/**
 * Частичное изменение: undefined — поле не меняется, null у времени —
 * очистить, reminders заменяет список целиком.
 */
export type UpdateEventDTO = Partial<EventFieldsDTO> & {
	note?: string;
	reminders?: number[];
};
