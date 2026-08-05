import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { CalendarNote, CalendarRange } from "../model/calendar-note.type";
import { toCalendarNote } from "./lib/mappers";
import type { CalendarNotePayload } from "./type/type";

/**
 * Замечания за диапазон дат. Страница запрашивает сетку месяца целиком
 * (42 дня), поэтому в ответ попадают и дни соседних месяцев.
 */
export async function listCalendarNotesApi(
	range: CalendarRange,
): Promise<CalendarNote[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<CalendarNotePayload[]>
	>("/calendar/notes", {
		params: { from: range.from, to: range.to },
	});

	return result.data.data.map(toCalendarNote);
}
