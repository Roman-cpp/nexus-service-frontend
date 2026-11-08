import type { PDFDocumentLoadingTask } from "pdfjs-dist";
import { fetchBookPdfRangeApi } from "@/entities/library";
import { loadPdfjs } from "@/shared/lib";

/** Кусок, которым pdf.js тянет документ: страница книги — обычно 20–200 КБ. */
const RANGE_CHUNK = 256 * 1024;

/**
 * Открывает PDF книги кусками через свой транспорт: каждый кусок — запрос
 * с Range через axios-клиент, а не fetch самого pdf.js. Если сессия
 * истекла посреди чтения, клиент обновит её и повторит запрос — иначе
 * читалка встала бы на первой же незагруженной странице.
 *
 * size — размер файла из карточки книги: с ним не нужен лишний HEAD.
 * onError — кусок не загрузился и после обновления сессии (нет сети).
 */
export async function openBookPdf(
	bookId: string,
	size: number,
	onError: (err: unknown) => void,
): Promise<PDFDocumentLoadingTask> {
	const { pdfjs, PDFJS_OPTIONS } = await loadPdfjs();

	const transport = new pdfjs.PDFDataRangeTransport(size, null);
	transport.requestDataRange = (begin: number, end: number) => {
		fetchBookPdfRangeApi(bookId, begin, end)
			.then((chunk) => transport.onDataRange(begin, chunk))
			.catch(onError);
	};

	return pdfjs.getDocument({
		range: transport,
		rangeChunkSize: RANGE_CHUNK,
		// не тянуть остаток файла в фоне: книгу на 100 МБ читают страницами
		disableAutoFetch: true,
		...PDFJS_OPTIONS,
	});
}
