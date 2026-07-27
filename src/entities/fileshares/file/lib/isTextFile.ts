const TEXT_EXTENSION = /\.(txt|log)$/i;

/*
 * Расширение — основной признак: `text/plain` браузер проставляет и `.md`, и
 * многим другим файлам, а при загрузке из архива тип бывает пустым или
 * `application/octet-stream`. Content-type остаётся запасным вариантом для
 * файлов без расширения.
 *
 * Проверять этот предикат нужно после `isMarkdownFile`: `.md` тоже приходит с
 * `text/plain`, но для него есть отдельный предпросмотр с разметкой.
 */
export function isTextFile(fileName: string, contentType?: string): boolean {
	if (TEXT_EXTENSION.test(fileName)) return true;

	const normalized = contentType?.split(";")[0].trim().toLowerCase();
	return normalized === "text/plain";
}
