import type { CalendarNote } from "../../model/calendar-note.type";
import type { CalendarNotePayload } from "../type/type";

export function toCalendarNote(payload: CalendarNotePayload): CalendarNote {
	return {
		id: payload.id,
		date: payload.date,
		text: payload.text,
		createdAt: payload.created_at,
		updatedAt: payload.updated_at,
	};
}
