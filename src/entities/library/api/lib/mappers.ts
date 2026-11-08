import type { UpdateBookDTO } from "../../model/library.dto";
import type {
	Book,
	BookFileInfo,
	BookSummary,
	PageMark,
	Shelf,
} from "../../model/library.type";
import type {
	BookFilePayload,
	BookPayload,
	BookSummaryPayload,
	PageMarkPayload,
	ShelfPayload,
} from "../type/type";

function toFile(p: BookFilePayload | null): BookFileInfo | null {
	return p && { id: p.id, size: p.size, createdAt: p.created_at };
}

export function toBookSummary(p: BookSummaryPayload): BookSummary {
	return {
		id: p.id,
		title: p.title,
		authors: p.authors,
		year: p.year,
		url: p.url,
		status: p.status,
		rating: p.rating,
		startedOn: p.started_on,
		finishedOn: p.finished_on,
		currentPage: p.current_page,
		pageCount: p.page_count,
		lastReadAt: p.last_read_at,
		shelfIds: p.shelf_ids,
		file: toFile(p.file),
		cover: toFile(p.cover),
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

export function toBook(p: BookPayload): Book {
	return { ...toBookSummary(p), description: p.description, note: p.note };
}

export function toShelf(p: ShelfPayload): Shelf {
	return { id: p.id, name: p.name, color: p.color, books: p.books };
}

export function toPageMark(p: PageMarkPayload): PageMark {
	return { id: p.id, page: p.page, label: p.label, createdAt: p.created_at };
}

/** Тело POST/PATCH книги: undefined в JSON не попадает — сервер поле не трогает. */
export function toBookBody(dto: UpdateBookDTO) {
	return {
		title: dto.title,
		authors: dto.authors,
		year: dto.year,
		description: dto.description,
		url: dto.url,
		status: dto.status,
		rating: dto.rating,
		started_on: dto.startedOn,
		finished_on: dto.finishedOn,
		note: dto.note,
		shelf_ids: dto.shelfIds,
	};
}
