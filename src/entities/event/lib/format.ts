import type { EventItem, EventStatus } from "../model/event.type";
import { fromDayKey } from "./dates";

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
	planned: "Планирую",
	going: "Иду",
	attended: "Был",
	cancelled: "Отменено",
};

export const EVENT_STATUSES: EventStatus[] = [
	"planned",
	"going",
	"attended",
	"cancelled",
];

const dayMonth = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
});
const dayMonthYear = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	year: "numeric",
});
const weekdayDayMonthYear = new Intl.DateTimeFormat("ru-RU", {
	weekday: "short",
	day: "numeric",
	month: "long",
	year: "numeric",
});
const monthYear = new Intl.DateTimeFormat("ru-RU", {
	month: "long",
	year: "numeric",
});
const weekdayShort = new Intl.DateTimeFormat("ru-RU", { weekday: "short" });

type When = Pick<EventItem, "startsOn" | "endsOn" | "startTime" | "endTime">;

/**
 * Полная подпись времени мероприятия:
 * «вт, 3 ноября 2026 г., 10:00–18:00»,
 * «3 ноября, 22:00 — 4 ноября 2026 г., 02:00»,
 * «3 — 5 ноября 2026 г.» (на весь день).
 */
export function formatEventWhen(e: When): string {
	const start = fromDayKey(e.startsOn);

	if (e.startsOn === e.endsOn) {
		const day = weekdayDayMonthYear.format(start);
		return e.startTime ? `${day}, ${formatEventTime(e)}` : day;
	}

	const end = fromDayKey(e.endsOn);
	const startLabel =
		start.getFullYear() === end.getFullYear()
			? dayMonth.format(start)
			: dayMonthYear.format(start);
	const endLabel = dayMonthYear.format(end);

	if (!e.startTime) return `${startLabel} — ${endLabel}`;
	const endTime = e.endTime ? `, ${e.endTime}` : "";
	return `${startLabel}, ${e.startTime} — ${endLabel}${endTime}`;
}

/** Только время: «10:00–18:00», «10:00» или «Весь день». */
export function formatEventTime(e: When): string {
	if (!e.startTime) return "Весь день";
	if (!e.endTime) return e.startTime;
	return `${e.startTime}–${e.endTime}`;
}

/** «4 ноября» — короткая дата без года. */
export function formatDayMonth(dayKey: string): string {
	return dayMonth.format(fromDayKey(dayKey));
}

/** «ноябрь 2026» — заголовок группы в списке. */
export function formatMonth(dayKey: string): string {
	return monthYear.format(fromDayKey(dayKey));
}

/** Число и день недели для плашки даты в карточке. */
export function formatDayBadge(dayKey: string): {
	day: number;
	weekday: string;
} {
	const date = fromDayKey(dayKey);
	return { day: date.getDate(), weekday: weekdayShort.format(date) };
}

/** Ссылка на карту: заданная пользователем или поиск адреса в Яндекс Картах. */
export function eventMapUrl(
	e: Pick<EventItem, "place" | "placeUrl">,
): string | null {
	if (e.placeUrl) return e.placeUrl;
	if (!e.place) return null;
	return `https://yandex.ru/maps/?text=${encodeURIComponent(e.place)}`;
}

/**
 * Мероприятие прошло, а пользователь так и не отметил, был ли он: статус
 * остался «Планирую» или «Иду». Такие предлагаем отметить.
 */
export function needsAttendanceMark(
	e: Pick<EventItem, "endsOn" | "status">,
	today: string,
): boolean {
	return e.endsOn < today && (e.status === "planned" || e.status === "going");
}
