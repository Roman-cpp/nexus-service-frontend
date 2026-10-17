/*
 * Распознавание QR: встроенный BarcodeDetector, где он есть (Chrome на
 * Android, Safari на macOS), иначе — zxing-wasm. Снаружи разницы не видно:
 * обе ветки отдают текст кода или null.
 */

// BarcodeDetector пока нет в lib.dom TypeScript — описываем нужный минимум.
interface NativeDetector {
	detect(source: ImageBitmapSource): Promise<{ rawValue: string }[]>;
}

interface NativeDetectorCtor {
	new (options: { formats: string[] }): NativeDetector;
	getSupportedFormats(): Promise<string[]>;
}

/**
 * Кадр сжимается до этой стороны перед zxing: 1080p-кадр раз в 150 мс
 * заметно греет слабый телефон, а QR, занимающий рамку, читается и так.
 */
const MAX_FRAME_SIDE = 960;

let nativeDetector: Promise<NativeDetector | null> | null = null;

/**
 * BarcodeDetector бывает объявлен, но пуст: на десктопном Linux конструктор
 * есть, а getSupportedFormats() отдаёт []. Поэтому проверяется сам формат.
 */
function getNativeDetector(): Promise<NativeDetector | null> {
	nativeDetector ??= (async () => {
		const Ctor = (globalThis as { BarcodeDetector?: NativeDetectorCtor })
			.BarcodeDetector;
		if (!Ctor) return null;
		try {
			const formats = await Ctor.getSupportedFormats();
			return formats.includes("qr_code")
				? new Ctor({ formats: ["qr_code"] })
				: null;
		} catch {
			return null;
		}
	})();
	return nativeDetector;
}

const loadZxing = () => import("./zxingReader");

export interface QrVideoDecoder {
	/** Распознаёт текущий кадр видео. */
	decode(video: HTMLVideoElement): Promise<string | null>;
}

/** Готовит распознаватель кадров: выбирает ветку и, если нужно, грузит wasm. */
export async function createQrVideoDecoder(): Promise<QrVideoDecoder> {
	const native = await getNativeDetector();
	if (native) {
		return {
			decode: async (video) =>
				(await native.detect(video))[0]?.rawValue ?? null,
		};
	}

	const { readQr } = await loadZxing();
	const canvas = document.createElement("canvas");
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	if (!ctx) throw new Error("canvas 2d недоступен");

	return {
		decode: async (video) => {
			const { videoWidth: w, videoHeight: h } = video;
			if (!w || !h) return null;

			const scale = Math.min(1, MAX_FRAME_SIDE / Math.max(w, h));
			canvas.width = Math.round(w * scale);
			canvas.height = Math.round(h * scale);
			ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
			return readQr(ctx.getImageData(0, 0, canvas.width, canvas.height));
		},
	};
}

/** Распознаёт QR на картинке — фото или скриншоте. */
export async function decodeQrImage(file: Blob): Promise<string | null> {
	const native = await getNativeDetector();
	if (native) {
		const bitmap = await createImageBitmap(file);
		try {
			const [code] = await native.detect(bitmap);
			if (code) return code.rawValue;
		} finally {
			bitmap.close();
		}
		// Встроенный детектор на фото с бликом или под углом сдаётся раньше
		// zxing с tryHarder — для одиночной картинки не жалко второй попытки.
	}

	const { readQr } = await loadZxing();
	return readQr(file);
}
