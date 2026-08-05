import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { CreateNoteDTO } from "../model/note.dto";
import type { Note } from "../model/note.type";
import { toNote } from "./lib/mappers";
import type { NotePayload } from "./type/type";

export async function createNoteApi(dto?: CreateNoteDTO): Promise<Note> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<NotePayload>>(
		"/notes",
		{
			title: dto?.title,
			content: dto?.content,
		},
	);

	return toNote(result.data.data);
}
