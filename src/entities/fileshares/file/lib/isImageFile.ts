const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|avif|bmp|svg|ico)$/i;

/*
 * Для картинок content-type от браузера обычно корректный, поэтому он здесь
 * основной признак — в отличие от `.md`, где приходится смотреть расширение.
 * Расширение остаётся запасным вариантом: при загрузке через drag-n-drop из
 * архива тип бывает пустым или `application/octet-stream`.
 */
export function isImageFile(fileName: string, contentType?: string): boolean {
	const normalized = contentType?.split(";")[0].trim().toLowerCase();
	if (normalized?.startsWith("image/")) return true;

	return IMAGE_EXTENSION.test(fileName);
}
