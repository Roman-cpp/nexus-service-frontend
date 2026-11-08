/**
 * Картинка, ужатая до maxWidth по ширине с сохранением пропорций, в JPEG —
 * например, обложка книги. Меньшую не увеличивает. Ориентацию по EXIF
 * createImageBitmap учитывает сам.
 */
export async function fitImage(file: Blob, maxWidth: number): Promise<Blob> {
	const bitmap = await createImageBitmap(file);
	try {
		const scale = Math.min(1, maxWidth / bitmap.width);
		const width = Math.round(bitmap.width * scale);
		const height = Math.round(bitmap.height * scale);

		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new Error("canvas 2d недоступен");
		// прозрачный PNG в JPEG без подложки стал бы черным
		ctx.fillStyle = "#fff";
		ctx.fillRect(0, 0, width, height);
		ctx.imageSmoothingQuality = "high";
		ctx.drawImage(bitmap, 0, 0, width, height);

		return await new Promise<Blob>((resolve, reject) =>
			canvas.toBlob(
				(blob) =>
					blob ? resolve(blob) : reject(new Error("не удалось сжать картинку")),
				"image/jpeg",
				0.88,
			),
		);
	} finally {
		bitmap.close();
	}
}
