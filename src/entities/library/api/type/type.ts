import type { BookStatus, ShelfColor } from "../../model/library.type";

export interface BookFilePayload {
	id: string;
	size: number;
	created_at: string;
}

export interface BookSummaryPayload {
	id: string;
	title: string;
	authors: string[];
	year: number | null;
	url: string;
	status: BookStatus;
	rating: number | null;
	started_on: string | null;
	finished_on: string | null;
	current_page: number | null;
	page_count: number | null;
	last_read_at: string | null;
	shelf_ids: string[];
	file: BookFilePayload | null;
	cover: BookFilePayload | null;
	created_at: string;
	updated_at: string;
}

export interface BookPayload extends BookSummaryPayload {
	description: string;
	note: string;
}

export interface ShelfPayload {
	id: string;
	name: string;
	color: ShelfColor;
	books: number;
}

export interface PageMarkPayload {
	id: string;
	book_id: string;
	page: number;
	label: string;
	created_at: string;
}
