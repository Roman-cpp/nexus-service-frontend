/** Сторона итоговой картинки (фото контакта, логотип): больше аватару не нужно, а весит в разы меньше. */
const SIDE = 512;

/**
 * Квадратное фото из любой картинки: центральный квадрат, ужатый до 512×512,
 * в JPEG. Делается в браузере — с телефона уходят десятки килобайт, а не
 * 5-мегабайтный снимок камеры. Ориентацию по EXIF createImageBitmap
 * учитывает сам (imageOrientation: "from-image" — по умолчанию).
 */
export async function squareImage(file: Blob): Promise<Blob> {
	const bitmap = await createImageBitmap(file);
	try {
		const side = Math.min(bitmap.width, bitmap.height);
		const sx = (bitmap.width - side) / 2;
		const sy = (bitmap.height - side) / 2;
		const out = Math.min(SIDE, side);

		const canvas = document.createElement("canvas");
		canvas.width = out;
		canvas.height = out;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new Error("canvas 2d недоступен");
		// прозрачный PNG в JPEG без подложки стал бы черным
		ctx.fillStyle = "#fff";
		ctx.fillRect(0, 0, out, out);
		ctx.imageSmoothingQuality = "high";
		ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, out, out);

		return await new Promise<Blob>((resolve, reject) =>
			canvas.toBlob(
				(blob) =>
					blob ? resolve(blob) : reject(new Error("не удалось сжать фото")),
				"image/jpeg",
				0.88,
			),
		);
	} finally {
		bitmap.close();
	}
}
