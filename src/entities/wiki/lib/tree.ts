import type { WikiNode } from "../model/wiki.type";

/**
 * Соседи по родителю; ключ null — корень. Порядок — как на сервере:
 * position, при равных — название в нижнем регистре. Совпадать с сервером
 * обязано: перенос шлёт номер среди соседей, и при другом порядке страница
 * встала бы не туда, куда её перетащили.
 */
export function childrenMap(nodes: WikiNode[]): Map<string | null, WikiNode[]> {
	const map = new Map<string | null, WikiNode[]>();
	for (const n of nodes) {
		const list = map.get(n.parentId);
		if (list) list.push(n);
		else map.set(n.parentId, [n]);
	}
	for (const list of map.values()) {
		list.sort((a, b) => {
			if (a.position !== b.position) return a.position - b.position;
			const x = a.title.toLowerCase();
			const y = b.title.toLowerCase();
			return x < y ? -1 : x > y ? 1 : 0;
		});
	}
	return map;
}

/** Предки страницы от корня, без неё самой — для хлебных крошек. */
export function ancestorsOf(nodes: WikiNode[], id: string): WikiNode[] {
	const byId = new Map(nodes.map((n) => [n.id, n]));
	const out: WikiNode[] = [];
	let cursor = byId.get(id)?.parentId ?? null;
	// предел — защита от кольца в испорченных данных
	while (cursor && out.length < 64) {
		const node = byId.get(cursor);
		if (!node) break;
		out.unshift(node);
		cursor = node.parentId;
	}
	return out;
}

/**
 * Все страницы в порядке чтения: страница, затем её вложенные, затем
 * следующая соседка. По нему считаются «предыдущая» и «следующая».
 */
export function readingOrder(nodes: WikiNode[]): WikiNode[] {
	const children = childrenMap(nodes);
	const out: WikiNode[] = [];
	const walk = (parent: string | null, depth: number) => {
		if (depth > 64) return;
		for (const n of children.get(parent) ?? []) {
			out.push(n);
			walk(n.id, depth + 1);
		}
	};
	walk(null, 0);
	return out;
}

/** Сколько страниц во всей ветке под страницей, без неё самой. */
export function descendantsCount(nodes: WikiNode[], id: string): number {
	const children = childrenMap(nodes);
	let count = 0;
	const walk = (parent: string, depth: number) => {
		if (depth > 64) return;
		for (const n of children.get(parent) ?? []) {
			count++;
			walk(n.id, depth + 1);
		}
	};
	walk(id, 0);
	return count;
}

/**
 * Лежит ли target внутри страницы id (или совпадает с ней): туда её не
 * перенести — ветка замкнулась бы в кольцо. Так же проверяет сервер.
 */
export function isInside(
	nodes: WikiNode[],
	target: string | null,
	id: string,
): boolean {
	const byId = new Map(nodes.map((n) => [n.id, n]));
	let cursor = target;
	for (let depth = 0; cursor; depth++) {
		if (cursor === id || depth > 64) return true;
		cursor = byId.get(cursor)?.parentId ?? null;
	}
	return false;
}

/** «Проекты / Nexus / API» — путь страницы для списков выбора. */
export function pathLabel(nodes: WikiNode[], id: string): string {
	const node = nodes.find((n) => n.id === id);
	if (!node) return "";
	return [...ancestorsOf(nodes, id), node].map((n) => n.title).join(" / ");
}
