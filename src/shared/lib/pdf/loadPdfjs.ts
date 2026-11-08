/** pdf.js с настроенным воркером; повторные вызовы получают тот же модуль. */
export function loadPdfjs() {
	return import("./pdfjs-runtime");
}

export type PdfjsRuntime = Awaited<ReturnType<typeof loadPdfjs>>;
