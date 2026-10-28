import { axiosClientNexus } from "@/core/http-client";
import { envConfig } from "@/shared/config";
import type { HttpSuccessResponse } from "@/shared/model";
import { todayDayKey } from "../lib/days";
import type {
	BookListFilter,
	CreateBookDTO,
	UpdateBookDTO,
} from "../model/library.dto";
import type { Book, BookSummary, LibraryUsage } from "../model/library.type";
import { toBook, toBookBody, toBookSummary } from "./lib/mappers";
import type { BookPayload, BookSummaryPayload } from "./type/type";

export async function listBooksApi(
	filter: BookListFilter,
): Promise<BookSummary[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<BookSummaryPayload[]>
	>("/library/books", {
		params: {
			status: filter.status,
			shelf: filter.shelfId,
			q: filter.q || undefined,
			sort: filter.sort,
		},
	});
	return result.data.data.map(toBookSummary);
}

export async function getBookApi(id: string): Promise<Book> {
	const result = await axiosClientNexus.get<HttpSuccessResponse<BookPayload>>(
		`/library/books/${id}`,
	);
	return toBook(result.data.data);
}

export async function createBookApi(dto: CreateBookDTO): Promise<Book> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<BookPayload>>(
		"/library/books",
		toBookBody(dto),
		{ params: { today: todayDayKey() } },
	);
	return toBook(result.data.data);
}

export async function updateBookApi(
	id: string,
	dto: UpdateBookDTO,
): Promise<Book> {
	const result = await axiosClientNexus.patch<HttpSuccessResponse<BookPayload>>(
		`/library/books/${id}`,
		toBookBody(dto),
		{
			params: { today: todayDayKey() },
		},
	);
	return toBook(result.data.data);
}

export async function deleteBookApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/library/books/${id}`);
}

export async function saveProgressApi(id: string, page: number): Promise<Book> {
	const result = await axiosClientNexus.put<HttpSuccessResponse<BookPayload>>(
		`/library/books/${id}/progress`,
		{ page },
		{ params: { today: todayDayKey() } },
	);
	return toBook(result.data.data);
}

/**
 * Прогресс при закрытии вкладки: axios к этому моменту уже не успеет, а
 * fetch с keepalive браузер доотправит сам. Ответ никто не прочтёт.
 */
export function saveProgressOnLeave(id: string, page: number): void {
	const url = `${envConfig.service.nexus}/library/books/${id}/progress?today=${todayDayKey()}`;
	void fetch(url, {
		method: "PUT",
		keepalive: true,
		credentials: "include",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ page }),
	}).catch(() => {});
}

/**
 * Загрузка PDF. Таймаут клиента (15 с) снят: 100 МБ по мобильной сети
 * идут минутами. pageCount сервер не проверяет — его считает pdf.js.
 */
export async function uploadBookPdfApi(
	id: string,
	file: Blob,
	pageCount: number | null,
	onProgress?: (fraction: number) => void,
): Promise<Book> {
	const form = new FormData();
	form.append("file", file, "book.pdf");
	if (pageCount) form.append("page_count", String(pageCount));
	const result = await axiosClientNexus.put<HttpSuccessResponse<BookPayload>>(
		`/library/books/${id}/file`,
		form,
		{
			timeout: 0,
			headers: { "Content-Type": "multipart/form-data" },
			onUploadProgress: (e) => {
				if (onProgress && e.total) onProgress(e.loaded / e.total);
			},
		},
	);
	return toBook(result.data.data);
}

export async function deleteBookPdfApi(id: string): Promise<Book> {
	const result = await axiosClientNexus.delete<
		HttpSuccessResponse<BookPayload>
	>(`/library/books/${id}/file`);
	return toBook(result.data.data);
}

/** Обложка — байты картинки прямо в теле, как фото контакта. */
export async function uploadBookCoverApi(
	id: string,
	cover: Blob,
): Promise<Book> {
	const result = await axiosClientNexus.put<HttpSuccessResponse<BookPayload>>(
		`/library/books/${id}/cover`,
		cover,
		{ headers: { "Content-Type": cover.type || "image/jpeg" } },
	);
	return toBook(result.data.data);
}

export async function deleteBookCoverApi(id: string): Promise<Book> {
	const result = await axiosClientNexus.delete<
		HttpSuccessResponse<BookPayload>
	>(`/library/books/${id}/cover`);
	return toBook(result.data.data);
}

/**
 * Кусок PDF для читалки. Через axios, а не напрямую из pdf.js: если сессия
 * истекла посреди чтения, клиент сам обновит её и повторит запрос.
 */
export async function fetchBookPdfRangeApi(
	id: string,
	begin: number,
	end: number,
): Promise<Uint8Array> {
	const result = await axiosClientNexus.get<ArrayBuffer>(
		`/library/books/${id}/file`,
		{
			responseType: "arraybuffer",
			timeout: 60_000,
			headers: { Range: `bytes=${begin}-${end - 1}` },
		},
	);
	return new Uint8Array(result.data);
}

export async function getLibraryUsageApi(): Promise<LibraryUsage> {
	const result =
		await axiosClientNexus.get<HttpSuccessResponse<LibraryUsage>>(
			"/library/usage",
		);
	return result.data.data;
}
