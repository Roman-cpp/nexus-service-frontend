/** Что пользователь делает с книгой. */
export type BookStatus = "want" | "reading" | "done" | "dropped";

export type ShelfColor =
	| "gray"
	| "blue"
	| "green"
	| "yellow"
	| "orange"
	| "red"
	| "purple";

/** Сведения о файле. id меняется при каждой замене — годится в ключ кеша. */
export interface BookFileInfo {
	id: string;
	size: number;
	createdAt: string;
}

/** Книга в списке: без аннотации и заметки. */
export interface BookSummary {
	id: string;
	title: string;
	authors: string[];
	year: number | null;
	url: string;
	status: BookStatus;
	/** 1–5 или null — без оценки */
	rating: number | null;
	/** YYYY-MM-DD */
	startedOn: string | null;
	finishedOn: string | null;
	currentPage: number | null;
	pageCount: number | null;
	lastReadAt: string | null;
	shelfIds: string[];
	/** PDF книги; null — только ссылка или вообще ничего */
	file: BookFileInfo | null;
	cover: BookFileInfo | null;
	createdAt: string;
	updatedAt: string;
}

export interface Book extends BookSummary {
	description: string;
	/** Markdown */
	note: string;
}

export interface Shelf {
	id: string;
	name: string;
	color: ShelfColor;
	/** сколько книг на полке */
	books: number;
}

/** Закладка страницы PDF. */
export interface PageMark {
	id: string;
	page: number;
	label: string;
	createdAt: string;
}

/** Место под файлы библиотеки, байты. */
export interface LibraryUsage {
	used: number;
	limit: number;
}
