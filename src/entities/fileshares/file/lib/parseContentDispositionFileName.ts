/**
 * Бэкенд шлёт оба параметра: `filename` в ASCII для старых клиентов и
 * `filename*` по RFC 5987 — с процентным кодированием, поэтому кириллица и
 * спецсимволы переживают заголовок. Читаем сначала второй: в первом имя
 * уже потеряло всё, что не влезло в ASCII.
 */
export function parseContentDispositionFileName(
	disposition: string | undefined,
): string | null {
	if (!disposition) return null;

	const extended = disposition.match(/filename\*=UTF-8''([^;]+)/i);
	if (extended) {
		try {
			return decodeURIComponent(extended[1]);
		} catch {
			// Битое процентное кодирование — не роняем скачивание, а
			// откатываемся на ASCII-вариант ниже.
		}
	}

	const plain = disposition.match(/filename="?([^";]+)"?/i);
	return plain ? plain[1] : null;
}
