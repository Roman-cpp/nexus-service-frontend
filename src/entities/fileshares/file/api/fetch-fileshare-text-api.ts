import { axiosClientNexus } from "@/core/http-client";

/** Сколько байт тянем в модалку. Остальное — через «Скачать» в меню карточки. */
export const TEXT_PREVIEW_LIMIT = 256 * 1024;

export interface FilesharePreviewText {
	text: string;
	/** Файл длиннее лимита — показано только его начало. */
	truncated: boolean;
}

/**
 * Читает начало файла как текст — для предпросмотра без скачивания целиком.
 * Эндпоинт превью, а не `/dl`, поэтому счётчик скачиваний не растёт.
 *
 * Тело берём байтами и раскодируем сами: сервер определяет кодировку по
 * содержимому и присылает её меткой в Content-Type, а строковый разбор её
 * игнорирует — в зависимости от адаптера axios декодирует то по заголовку,
 * то всегда как UTF-8. Явный TextDecoder убирает эту разницу, и файл в
 * windows-1251 читается так же, как в блокноте.
 */
export async function fetchFileshareTextApi(
	token: string,
): Promise<FilesharePreviewText> {
	const result = await axiosClientNexus.get<ArrayBuffer>(
		`/files/preview/${encodeURIComponent(token)}`,
		{
			responseType: "arraybuffer",
			headers: { Range: `bytes=0-${TEXT_PREVIEW_LIMIT - 1}` },
			// 206 — ожидаемый успех, а не ошибка: сервер отдаёт его на любой
			// валидный Range, даже когда диапазон покрывает файл целиком.
			validateStatus: (status) => status === 200 || status === 206,
		},
	);

	const contentType = result.headers["content-type"] as string | undefined;
	const contentRange = result.headers["content-range"] as string | undefined;
	const bytes = new Uint8Array(result.data);

	if (!isTruncated(contentRange)) {
		return { text: decode(bytes, contentType), truncated: false };
	}

	return { text: decode(dropPartialTail(bytes), contentType), truncated: true };
}

/**
 * Усечение видно только по `Content-Range: bytes 0-262143/1048576`: статус 206
 * приходит и на файл меньше лимита, поэтому по нему судить нельзя.
 */
function isTruncated(contentRange: string | undefined): boolean {
	const match = contentRange?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
	if (!match) return false;

	return Number(match[2]) + 1 < Number(match[3]);
}

/**
 * `bytes=0-N` режет по байтам и может разрубить символ посередине.
 * Отбрасываем последнюю строку целиком: она всё равно неполная, а вместе с
 * ней уходит и обрывок.
 */
function dropPartialTail(bytes: Uint8Array): Uint8Array {
	const lastBreak = bytes.lastIndexOf(0x0a);
	if (lastBreak !== -1) return bytes.subarray(0, lastBreak);

	// Ни одного перевода строки на весь лимит — резать нечего. Обрывок
	// превратится в один U+FFFD, его снимет уже строковая обрезка.
	return bytes;
}

/**
 * Метка кодировки приходит из Content-Type: сервер выбирает её по самим
 * байтам файла. Незнакомую метку TextDecoder отвергает исключением, поэтому
 * на такой случай остаётся UTF-8 — с ним содержимое хотя бы частично
 * читаемо, в отличие от пустого экрана.
 */
function decode(bytes: Uint8Array, contentType: string | undefined): string {
	const charset =
		contentType
			?.match(/charset=([^;]+)/i)?.[1]
			.trim()
			.toLowerCase() ?? "utf-8";

	let text: string;
	try {
		text = new TextDecoder(charset).decode(bytes);
	} catch {
		text = new TextDecoder().decode(bytes);
	}

	// Хвостовой обрывок символа, если резать было не по чему.
	return text.replace(/�+$/, "");
}
