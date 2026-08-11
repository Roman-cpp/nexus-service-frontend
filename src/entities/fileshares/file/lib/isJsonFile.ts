/*
 * Расширения ровно те, для которых у Shiki берётся грамматика json:
 * предпросмотр обещает подсветку, и расходиться этим двум спискам нельзя.
 */
const JSON_EXTENSION = /\.(json|jsonc|json5)$/i;

/**
 * Проверять этот предикат нужно до `isTextFile` и `isCodeFile`: оба забирают
 * json себе — первый по content-type `text/plain`, с которым его нередко
 * отдают, второй по расширению. Для json есть отдельное окно: оно ещё и
 * форматирует содержимое.
 *
 * Content-type — запасной признак, для файлов без расширения. Подсветку он
 * не даёт (грамматика выбирается по имени), но форматирование остаётся.
 */
export function isJsonFile(fileName: string, contentType?: string): boolean {
	if (JSON_EXTENSION.test(fileName)) return true;

	const normalized = contentType?.split(";")[0].trim().toLowerCase();
	if (!normalized) return false;

	// `application/json`, а также `application/ld+json`, `application/problem+json`
	return normalized === "application/json" || normalized.endsWith("+json");
}
