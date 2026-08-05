/**
 * Замечание на календарный день.
 *
 * `date` — строка YYYY-MM-DD, а не Date: это календарная дата, а не момент
 * времени. Она приходит и уходит на сервер как есть, иначе перевод в UTC и
 * обратно увёл бы замечание на соседний день у пользователей с TZ ≠ UTC.
 */
export interface CalendarNote {
	id: string;
	date: string;
	text: string;
	createdAt: string;
	updatedAt: string;
}

/** Диапазон дат, обе границы включительно. */
export interface CalendarRange {
	from: string;
	to: string;
}

export interface SaveCalendarNoteDTO {
	date: string;
	text: string;
}
