import type { Note, PublicNote } from "../../model/note.type";
import type { NotePayload, PublicNotePayload } from "../type/type";

export function toNote(payload: NotePayload): Note {
	return {
		id: payload.id,
		title: payload.title,
		content: payload.content,
		// сервер опускает поле у приватной заметки; наружу отдаём явный null,
		// чтобы «не расшарена» проверялось одинаково во всех местах
		shareToken: payload.share_token ?? null,
		createdAt: payload.created_at,
		updatedAt: payload.updated_at,
	};
}

export function toPublicNote(payload: PublicNotePayload): PublicNote {
	return {
		title: payload.title,
		content: payload.content,
		updatedAt: payload.updated_at,
	};
}
