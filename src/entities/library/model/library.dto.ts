import type { BookStatus, ShelfColor } from "./library.type";

export interface CreateBookDTO {
	title: string;
	authors?: string[];
	year?: number | null;
	description?: string;
	url?: string;
	status?: BookStatus;
	rating?: number | null;
	startedOn?: string | null;
	finishedOn?: string | null;
	note?: string;
	shelfIds?: string[];
}

/**
 * Частичная правка: undefined — не трогать; null у года, оценки и дат —
 * очистить.
 */
export type UpdateBookDTO = Partial<CreateBookDTO>;

export interface ShelfDTO {
	name?: string;
	color?: ShelfColor;
}

/** Фильтр списка. Пустые поля — без фильтра. */
export interface BookListFilter {
	status?: BookStatus;
	shelfId?: string;
	q?: string;
	sort?: BookSort;
}

export type BookSort = "updated" | "title" | "last_read" | "added";
