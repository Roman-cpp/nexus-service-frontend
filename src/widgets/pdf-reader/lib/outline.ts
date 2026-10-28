import type { PDFDocumentProxy } from "pdfjs-dist";

export interface OutlineItem {
	title: string;
	/** Номер страницы с единицы; null — пункт никуда не ведёт. */
	page: number | null;
	items: OutlineItem[];
}

type RawOutline = Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>;

/**
 * Оглавление PDF с уже найденными страницами: читалке нужен номер, а не
 * ссылка на объект PDF. Пустой массив — оглавления нет.
 */
export async function readOutline(
	doc: PDFDocumentProxy,
): Promise<OutlineItem[]> {
	const raw = await doc.getOutline().catch(() => null);
	return raw ? resolveItems(doc, raw) : [];
}

async function resolveItems(
	doc: PDFDocumentProxy,
	items: RawOutline,
): Promise<OutlineItem[]> {
	return Promise.all(
		items.map(async (item) => ({
			title: item.title.trim() || "Без названия",
			page: await destPage(doc, item.dest),
			items: await resolveItems(doc, item.items as RawOutline),
		})),
	);
}

async function destPage(
	doc: PDFDocumentProxy,
	dest: string | unknown[] | null,
): Promise<number | null> {
	try {
		const explicit =
			typeof dest === "string" ? await doc.getDestination(dest) : dest;
		const target = explicit?.[0];
		if (typeof target === "number") return target + 1;
		if (target && typeof target === "object") {
			return (
				(await doc.getPageIndex(target as { num: number; gen: number })) + 1
			);
		}
	} catch {
		// битая ссылка в оглавлении — пункт просто неактивен
	}
	return null;
}
