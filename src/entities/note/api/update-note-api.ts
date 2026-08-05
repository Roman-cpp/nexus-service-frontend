import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { UpdateNoteDTO } from "../model/note.dto";
import type { Note } from "../model/note.type";
import { toNote } from "./lib/mappers";
import type { NotePayload } from "./type/type";

/**
 * PATCH, а не PUT: автосейв шлёт ровно то поле, которое изменилось.
 * Поля со значением undefined в тело не попадают — сервер такие не трогает.
 */
export async function updateNoteApi(
	id: string,
	dto: UpdateNoteDTO,
): Promise<Note> {
	const result = await axiosClientNexus.patch<HttpSuccessResponse<NotePayload>>(
		`/notes/${id}`,
		{
			title: dto.title,
			content: dto.content,
		},
	);

	return toNote(result.data.data);
}
