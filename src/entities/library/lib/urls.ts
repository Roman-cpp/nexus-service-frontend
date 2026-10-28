import { envConfig } from "@/shared/config";

/** PDF книги: inline с Range — для читалки; download — скачать файлом. */
export function bookFileUrl(bookId: string, download = false): string {
	const url = `${envConfig.service.nexus}/library/books/${bookId}/file`;
	return download ? `${url}?download=1` : url;
}

/**
 * Обложка для <img>. id обложки в адресе: новая обложка — новый адрес, а
 * сервер отдаёт их с неизменяемым кешем.
 */
export function bookCoverUrl(bookId: string, coverId: string): string {
	return `${envConfig.service.nexus}/library/books/${bookId}/cover?v=${coverId}`;
}
