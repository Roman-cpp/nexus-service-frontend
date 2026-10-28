import type { BookSummary } from "../model/library.type";

/** Прогресс чтения в процентах; null — читать нечего или ещё не открывали. */
export function readingPercent(book: BookSummary): number | null {
	if (!book.file || !book.currentPage || !book.pageCount) return null;
	return Math.min(100, Math.round((book.currentPage / book.pageCount) * 100));
}

export function formatAuthors(authors: string[]): string {
	return authors.join(", ");
}

/** «12,4 МБ» */
export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} Б`;
	const units = ["КБ", "МБ", "ГБ"];
	let value = bytes / 1024;
	let unit = 0;
	while (value >= 1024 && unit < units.length - 1) {
		value /= 1024;
		unit++;
	}
	return `${value.toLocaleString("ru-RU", { maximumFractionDigits: value < 10 ? 1 : 0 })} ${units[unit]}`;
}

/** Хост ссылки для подписи: «litres.ru». */
export function urlHost(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
}
