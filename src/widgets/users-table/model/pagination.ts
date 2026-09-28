/** Номер страницы (с нуля) или разрыв между номерами. */
export type PageItem = number | "gap";

/** Сколько соседей текущей страницы показывать с каждой стороны. */
const SIBLINGS = 1;

/**
 * Номера для пагинации: первая и последняя страница видны всегда, вокруг
 * текущей — по SIBLINGS соседей, остальное сворачивается в многоточие.
 * Разрыв ставится, только если прячет хотя бы две страницы: вместо одной
 * скрытой честнее показать её номер — места он занимает столько же.
 *
 *   pageItems(0, 20) → 0 1 2 … 19
 *   pageItems(9, 20) → 0 … 8 9 10 … 19
 */
export function pageItems(current: number, count: number): PageItem[] {
	const pages = new Set<number>([0, count - 1]);
	for (let i = current - SIBLINGS; i <= current + SIBLINGS; i++) {
		if (i >= 0 && i < count) pages.add(i);
	}

	const sorted = [...pages].filter((p) => p >= 0).sort((a, b) => a - b);
	const items: PageItem[] = [];
	for (const page of sorted) {
		const prev = items.at(-1);
		if (typeof prev === "number") {
			if (page - prev === 2) items.push(prev + 1);
			else if (page - prev > 2) items.push("gap");
		}
		items.push(page);
	}
	return items;
}
