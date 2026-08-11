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
 * `responseType: "text"` отключает и автоматический JSON-парсинг в axios,
 * так что markdown, начинающийся с `{`, останется строкой.
 */
export async function fetchFileshareTextApi(
	token: string,
): Promise<FilesharePreviewText> {
	const result = await axiosClientNexus.get<string>(
		`/files/preview/${encodeURIComponent(token)}`,
		{
			responseType: "text",
			headers: { Range: `bytes=0-${TEXT_PREVIEW_LIMIT - 1}` },
			// 206 — ожидаемый успех, а не ошибка: сервер отдаёт его на любой
			// валидный Range, даже когда диапазон покрывает файл целиком.
			validateStatus: (status) => status === 200 || status === 206,
		},
	);

	const contentRange = result.headers["content-range"] as string | undefined;
	if (!isTruncated(contentRange)) {
		return { text: result.data, truncated: false };
	}

	return { text: dropPartialTail(result.data), truncated: true };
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
 * `bytes=0-N` режет по байтам и может разрубить UTF-8 посередине — на месте
 * обрывка браузер оставляет U+FFFD. Отбрасываем последнюю строку целиком: она
 * всё равно неполная, а вместе с ней уходит и битый символ.
 */
function dropPartialTail(text: string): string {
	const lastBreak = text.lastIndexOf("\n");
	if (lastBreak !== -1) return text.slice(0, lastBreak);

	// Ни одного перевода строки на весь лимит — резать нечего, снимаем
	// только сам обрывок.
	return text.replace(/�+$/, "");
}
