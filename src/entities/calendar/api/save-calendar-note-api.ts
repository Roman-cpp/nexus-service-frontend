import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type {
	CalendarNote,
	SaveCalendarNoteDTO,
} from "../model/calendar-note.type";
import { toCalendarNote } from "./lib/mappers";
import type { CalendarNotePayload } from "./type/type";

/**
 * Upsert по дате: записи нет — создаётся, есть — перезаписывается текст.
 * Клиенту различать эти случаи не нужно, поэтому и там, и там 200.
 */
export async function saveCalendarNoteApi(
	dto: SaveCalendarNoteDTO,
): Promise<CalendarNote> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<CalendarNotePayload>
	>(`/calendar/notes/${dto.date}`, { text: dto.text });

	return toCalendarNote(result.data.data);
}
