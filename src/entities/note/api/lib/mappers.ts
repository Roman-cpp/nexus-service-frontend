import type { Note } from "../../model/note.type";
import type { NotePayload } from "../type/type";

export function toNote(payload: NotePayload): Note {
	return {
		id: payload.id,
		title: payload.title,
		content: payload.content,
		createdAt: payload.created_at,
		updatedAt: payload.updated_at,
	};
}
