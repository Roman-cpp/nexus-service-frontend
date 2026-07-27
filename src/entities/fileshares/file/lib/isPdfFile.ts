const PDF_EXTENSION = /\.pdf$/i;

/*
 * Для PDF браузер обычно проставляет `application/pdf` — он здесь основной
 * признак. Расширение остаётся запасным вариантом: при загрузке из архива или
 * через drag-n-drop тип бывает пустым или `application/octet-stream`.
 */
export function isPdfFile(fileName: string, contentType?: string): boolean {
	const normalized = contentType?.split(";")[0].trim().toLowerCase();
	if (normalized === "application/pdf") return true;

	return PDF_EXTENSION.test(fileName);
}
