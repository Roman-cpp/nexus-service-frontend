/*
 * Дни мероприятий — строки YYYY-MM-DD «по часам на стене». В Date они
 * переводятся только для подписей и всегда как местная полночь: разбор
 * строки через new Date("2026-11-03") дал бы полночь UTC, и западнее
 * Гринвича подпись съехала бы на предыдущий день.
 */

/** Ключ дня по местному времени браузера. */
export function toDayKey(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, "0");
	const d = String(date.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

/** Местная полночь дня. */
export function fromDayKey(key: string): Date {
	const [y, m, d] = key.split("-").map(Number);
	return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
	const date = fromDayKey(key);
	date.setDate(date.getDate() + days);
	return toDayKey(date);
}

export function todayKey(): string {
	return toDayKey(new Date());
}

/**
 * IANA-пояс браузера: с ним сервер переводит время мероприятия в момент на
 * шкале UTC (напоминания). Без Intl — UTC, это лучше, чем отказ сохранить.
 */
export function browserTimeZone(): string {
	try {
		return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
	} catch {
		return "UTC";
	}
}
