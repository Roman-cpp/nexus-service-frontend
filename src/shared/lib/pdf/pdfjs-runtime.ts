import * as pdfjs from "pdfjs-dist";
import PdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?worker";

/*
 * Модуль грузится только через loadPdfjs(): pdf.js с воркером — почти два
 * мегабайта, и попадать в общий бандл им незачем.
 *
 * Воркер — через ?worker, а не ?url: так Vite собирает его в обычный .js.
 * Файл .mjs nginx фронтенда может отдать как application/octet-stream, и
 * модульный воркер с таким типом браузер не запустит.
 *
 * Воркер один на всё приложение и передаётся каждому документу явно
 * (PDFJS_OPTIONS.worker). Через GlobalWorkerOptions.workerPort нельзя:
 * тогда destroy() документа закрывает и общий воркер, и следующий
 * getDocument, начатый до конца закрытия, падает — например, при повторном
 * эффекте в StrictMode или быстром переходе между книгами.
 */
const worker = new pdfjs.PDFWorker({
	// в d.ts тип port выведен из значения по умолчанию (null), хотя по
	// документации (PDFWorkerParameters) это Worker
	port: new PdfWorker() as unknown as null,
});

/** Данные, которые pdf.js догружает по ходу (см. pdfjsAssets в vite.config.ts). */
const assets = `/pdfjs/${pdfjs.version}`;

/** Общие параметры getDocument: воркер и адреса данных pdf.js. */
export const PDFJS_OPTIONS = {
	worker,
	cMapUrl: `${assets}/cmaps/`,
	cMapPacked: true,
	standardFontDataUrl: `${assets}/standard_fonts/`,
	wasmUrl: `${assets}/wasm/`,
	iccUrl: `${assets}/iccs/`,
} as const;

export { pdfjs };
