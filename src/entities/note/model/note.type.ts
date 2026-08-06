export interface Note {
	id: string;
	/** Может быть пустым: «+ Новая» создаёт заметку до ввода текста. */
	title: string;
	/** Тело в Markdown, отдаётся сервером как есть — рендер на клиенте. */
	content: string;
	/** Токен публичной ссылки; null — заметка доступна только владельцу. */
	shareToken: string | null;
	createdAt: string;
	updatedAt: string;
}

/**
 * Заметка, открытая по публичной ссылке. Отдельный тип, а не Partial<Note>:
 * сервер намеренно отдаёт получателю три поля, и id заметки среди них нет.
 */
export interface PublicNote {
	title: string;
	content: string;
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
