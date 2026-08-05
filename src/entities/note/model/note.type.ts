export interface Note {
	id: string;
	/** Может быть пустым: «+ Новая» создаёт заметку до ввода текста. */
	title: string;
	/** Тело в Markdown, отдаётся сервером как есть — рендер на клиенте. */
	content: string;
	createdAt: string;
	updatedAt: string;
}

export interface NotePagination {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

export interface NoteList {
	data: Note[];
	pagination: NotePagination;
}
