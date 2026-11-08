/** Размер страницы в единицах PDF (масштаб 1). */
export interface PageSize {
	width: number;
	height: number;
}

/** Зазор между страницами и отступ ленты сверху и снизу, px. */
export const PAGE_GAP = 12;

/** Верх каждой страницы в ленте при масштабе scale. */
export function pageTops(sizes: PageSize[], scale: number): number[] {
	const tops = new Array<number>(sizes.length);
	let y = PAGE_GAP;
	for (let i = 0; i < sizes.length; i++) {
		tops[i] = y;
		y += Math.round(sizes[i].height * scale) + PAGE_GAP;
	}
	return tops;
}

/** Номер (с нуля) последней страницы, чей верх не ниже y. */
export function pageAt(tops: number[], y: number): number {
	let lo = 0;
	let hi = tops.length - 1;
	while (lo < hi) {
		const mid = (lo + hi + 1) >> 1;
		if (tops[mid] <= y) lo = mid;
		else hi = mid - 1;
	}
	return lo;
}
