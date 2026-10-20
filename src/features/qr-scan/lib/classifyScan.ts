/**
 * Что оказалось в QR-коде:
 * - internal — ссылка на сам Nexus (вход по QR, общая заметка, комната):
 *   открывается внутри приложения, в этой же сессии;
 * - external — http(s)-ссылка на другой сайт: сама не открывается, сначала
 *   пользователь видит адрес;
 * - text — всё остальное, включая javascript:, data: и прочие схемы: их
 *   можно только скопировать или сохранить, но не открыть.
 */
export type ScanResult =
	| { kind: "internal"; path: string }
	| { kind: "external"; url: string }
	| { kind: "text"; text: string };

export function classifyScan(
	raw: string,
	origin = window.location.origin,
): ScanResult {
	const text = raw.trim();

	let url: URL;
	try {
		url = new URL(text);
	} catch {
		return { kind: "text", text: raw };
	}

	if (url.protocol !== "http:" && url.protocol !== "https:") {
		return { kind: "text", text: raw };
	}

	// /api — не маршрут SPA, а ответ бэкенда (например, скачивание файла):
	// роутер показал бы на нём «Не найдено», поэтому как обычная ссылка.
	if (url.origin === origin && !url.pathname.startsWith("/api/")) {
		return { kind: "internal", path: url.pathname + url.search + url.hash };
	}

	return { kind: "external", url: url.href };
}
