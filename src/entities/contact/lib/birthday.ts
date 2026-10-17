/*
 * День рождения — 'YYYY-MM-DD' или '--MM-DD' (год неизвестен). Даты
 * собираются как местная полночь — как дни мероприятий.
 */

const dayMonth = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
});
const dayMonthYear = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	year: "numeric",
});

export interface ParsedBirthday {
	/** null — год неизвестен */
	year: number | null;
	month: number;
	day: number;
}

export function parseBirthday(value: string): ParsedBirthday | null {
	const m = /^(\d{4}|-)-(\d{2})-(\d{2})$/.exec(value);
	if (!m) return null;
	return {
		year: m[1] === "-" ? null : Number(m[1]),
		month: Number(m[2]),
		day: Number(m[3]),
	};
}

/** «20 ноября 1996» или «20 ноября». */
export function formatBirthday(value: string): string {
	const b = parseBirthday(value);
	if (!b) return value;
	const date = new Date(b.year ?? 2000, b.month - 1, b.day);
	return b.year ? dayMonthYear.format(date) : dayMonth.format(date);
}

/** Ближайший день рождения (сегодня — считается) и сколько до него дней. */
export function nextBirthday(
	value: string,
	today = new Date(),
): { date: Date; inDays: number; turns: number | null } | null {
	const b = parseBirthday(value);
	if (!b) return null;
	const start = new Date(
		today.getFullYear(),
		today.getMonth(),
		today.getDate(),
	);

	for (const year of [start.getFullYear(), start.getFullYear() + 1]) {
		let day = b.day;
		// 29 февраля в невисокосный год — 28-е, как на сервере
		if (b.month === 2 && day === 29 && new Date(year, 1, 29).getMonth() !== 1)
			day = 28;
		const date = new Date(year, b.month - 1, day);
		if (date >= start) {
			return {
				date,
				inDays: Math.round((date.getTime() - start.getTime()) / 86400000),
				turns: b.year ? year - b.year : null,
			};
		}
	}
	return null;
}

/** «30 лет», «21 год», «2 года». */
export function formatAge(years: number): string {
	const mod10 = years % 10;
	const mod100 = years % 100;
	if (mod10 === 1 && mod100 !== 11) return `${years} год`;
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14))
		return `${years} года`;
	return `${years} лет`;
}

export const BIRTHDAY_REMIND_OPTIONS: {
	value: number | null;
	label: string;
}[] = [
	{ value: null, label: "Не напоминать" },
	{ value: 0, label: "В день рождения, 09:00" },
	{ value: 1, label: "За день" },
	{ value: 3, label: "За 3 дня" },
	{ value: 7, label: "За неделю" },
];
