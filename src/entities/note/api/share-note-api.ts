import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Note } from "../model/note.type";
import { toNote } from "./lib/mappers";
import type { NotePayload } from "./type/type";

/**
 * Включает публичный доступ и возвращает заметку целиком — вместе с токеном.
 * Идемпотентно: у уже расшаренной заметки сервер вернёт прежний токен,
 * поэтому повторный клик не убивает разосланную ссылку.
 */
export async function shareNoteApi(id: string): Promise<Note> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<NotePayload>>(
		`/notes/${id}/share`,
	);

	return toNote(result.data.data);
}
