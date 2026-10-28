import { loadPdfjs } from "./loadPdfjs";

/** Ширина обложки: в сетке она ~180 px, запас — на экраны с плотностью 2–3. */
const COVER_WIDTH = 480;

export interface PdfFileInfo {
	pageCount: number;
	/** Из метаданных PDF; пустая строка — не заполнено. */
	title: string;
	author: string;
}

/**
 * Число страниц и метаданные PDF с диска — чтобы до загрузки подставить
 * название и автора в форму. null — файл не открылся как PDF (битый или с
 * паролем): загрузить его всё равно можно, сервер проверит сигнатуру.
 */
export async function readPdfFile(file: Blob): Promise<PdfFileInfo | null> {
	const { pdfjs, PDFJS_OPTIONS } = await loadPdfjs();
	const task = pdfjs.getDocument({
		data: new Uint8Array(await file.arrayBuffer()),
		...PDFJS_OPTIONS,
	});
	try {
		const doc = await task.promise;
		const meta = await doc.getMetadata().catch(() => null);
		const info = (meta?.info ?? {}) as { Title?: unknown; Author?: unknown };
		return {
			pageCount: doc.numPages,
			title: cleanMeta(info.Title),
			author: cleanMeta(info.Author),
		};
	} catch {
		return null;
	} finally {
		await task.destroy();
	}
}

/**
 * Обложка из первой страницы: JPEG шириной COVER_WIDTH. Рисуется в
 * браузере — серверу не нужен ни mupdf, ни poppler. null — не вышло.
 */
export async function renderPdfCover(
	source: Blob | { url: string },
): Promise<Blob | null> {
	const { pdfjs, PDFJS_OPTIONS } = await loadPdfjs();
	const task = pdfjs.getDocument({
		...("url" in source
			? { url: source.url, withCredentials: true }
			: { data: new Uint8Array(await source.arrayBuffer()) }),
		...PDFJS_OPTIONS,
	});
	try {
		const doc = await task.promise;
		const page = await doc.getPage(1);
		const base = page.getViewport({ scale: 1 });
		const viewport = page.getViewport({ scale: COVER_WIDTH / base.width });

		const canvas = document.createElement("canvas");
		canvas.width = Math.round(viewport.width);
		canvas.height = Math.round(viewport.height);
		await page.render({ canvas, viewport, background: "#fff" }).promise;

		return await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, "image/jpeg", 0.85),
		);
	} catch {
		return null;
	} finally {
		await task.destroy();
	}
}

/** Метаданные PDF часто забиты мусором вида «Microsoft Word - doc1.docx». */
function cleanMeta(value: unknown): string {
	if (typeof value !== "string") return "";
	const text = value.replace(/\s+/g, " ").trim();
	if (/^(microsoft word|untitled|без названия)\b/i.test(text)) return "";
	if (/\.(docx?|pdf|odt|rtf|tex|indd)$/i.test(text)) return "";
	return text;
}
