const MARKDOWN_EXTENSION = /\.(md|markdown|mdown|mkd)$/i;

/*
 * Content-type приходит от браузера при загрузке и для `.md` часто оказывается
 * пустым, `text/plain` или `application/octet-stream`, поэтому основной
 * признак — расширение имени файла.
 */
const MARKDOWN_CONTENT_TYPES = new Set(["text/markdown", "text/x-markdown"]);

export function isMarkdownFile(
	fileName: string,
	contentType?: string,
): boolean {
	if (MARKDOWN_EXTENSION.test(fileName)) return true;

	const normalized = contentType?.split(";")[0].trim().toLowerCase();
	return normalized !== undefined && MARKDOWN_CONTENT_TYPES.has(normalized);
}
