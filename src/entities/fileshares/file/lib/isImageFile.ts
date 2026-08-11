const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|avif|bmp|ico)$/i;

/*
 * Для картинок content-type от браузера обычно корректный, поэтому он здесь
 * основной признак — в отличие от `.md`, где приходится смотреть расширение.
 * Расширение остаётся запасным вариантом: при загрузке через drag-n-drop из
 * архива тип бывает пустым или `application/octet-stream`.
 *
 * SVG намеренно не считается картинкой. Сервер не отдаёт его с родным типом —
 * это исполняемая разметка на origin API, то есть stored XSS, — и `<img>`
 * получил бы вместо картинки текст. Показывается он исходным кодом.
 */
export function isImageFile(fileName: string, contentType?: string): boolean {
	if (/\.svg$/i.test(fileName)) return false;

	const normalized = contentType?.split(";")[0].trim().toLowerCase();
	if (normalized === "image/svg+xml") return false;
	if (normalized?.startsWith("image/")) return true;

	return IMAGE_EXTENSION.test(fileName);
}
