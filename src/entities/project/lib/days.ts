/*
 * Срок задачи — день YYYY-MM-DD «по часам на стене», как день мероприятия.
 * «Сегодня» считается по местному времени браузера и уходит на сервер для
 * счётчика просроченных: в полночь по Москве на сервере в UTC ещё вчера.
 */

export function todayDayKey(): string {
	const now = new Date();
	const m = String(now.getMonth() + 1).padStart(2, "0");
	const d = String(now.getDate()).padStart(2, "0");
	return `${now.getFullYear()}-${m}-${d}`;
}

/** Просрочена — срок раньше сегодня и не выполнена. Строки ISO сравнимы. */
export function isOverdue(
	task: { dueOn: string | null; status: string },
	today = todayDayKey(),
): boolean {
	return task.dueOn !== null && task.status !== "done" && task.dueOn < today;
}

const dueFormat = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "short",
});
const dueFormatYear = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "short",
	year: "numeric",
});

/** «3 нояб.»; год — только если не текущий. Местная полночь, не UTC. */
export function formatDueOn(day: string): string {
	const [y, m, d] = day.split("-").map(Number);
	const date = new Date(y, m - 1, d);
	return date.getFullYear() === new Date().getFullYear()
		? dueFormat.format(date)
		: dueFormatYear.format(date);
}
