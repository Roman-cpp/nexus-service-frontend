/** Сегодня по часам пользователя, YYYY-MM-DD — им сервер помечает даты чтения. */
export function todayDayKey(): string {
	const d = new Date();
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const DAY_FORMAT = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	year: "numeric",
});

/** «12 октября 2026» из YYYY-MM-DD. */
export function formatDay(day: string): string {
	const [y, m, d] = day.split("-").map(Number);
	return DAY_FORMAT.format(new Date(y, m - 1, d));
}
