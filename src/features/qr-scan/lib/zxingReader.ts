import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

/*
 * Запасной распознаватель для браузеров без BarcodeDetector (iOS Safari,
 * Firefox, десктопный Chrome на Linux). Модуль грузится динамическим
 * import'ом, только когда он понадобился: в Chrome на Android ни этот код,
 * ни wasm почти на мегабайт не скачиваются вовсе.
 *
 * По умолчанию zxing-wasm тянет wasm с jsDelivr. Отдаём свой файл из сборки:
 * сторонний CDN не нужен, а service worker кладёт wasm в кеш, и сканер
 * работает в установленном PWA без сети.
 */
prepareZXingModule({
	overrides: {
		locateFile: (path: string, prefix: string) =>
			path.endsWith(".wasm") ? wasmUrl : prefix + path,
	},
});

const OPTIONS = {
	formats: ["QRCode" as const],
	maxNumberOfSymbols: 1,
	tryHarder: true,
};

/** Текст первого найденного QR-кода или null. */
export async function readQr(input: ImageData | Blob): Promise<string | null> {
	const [result] = await readBarcodes(input, OPTIONS);
	return result?.isValid ? result.text : null;
}
