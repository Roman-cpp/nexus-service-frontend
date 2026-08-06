export interface NotePayload {
	id: string;
	title: string;
	content: string;
	/** Приходит только у расшаренной заметки — у приватной поля нет вовсе. */
	share_token?: string;
	shared_at?: string;
	created_at: string;
	updated_at: string;
}

/** Заметка по публичной ссылке: без id, дат создания и владельца. */
export interface PublicNotePayload {
	title: string;
	content: string;
	updated_at: string;
}

export interface NoteListPayload {
	data: NotePayload[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		total_pages: number;
	};
}
