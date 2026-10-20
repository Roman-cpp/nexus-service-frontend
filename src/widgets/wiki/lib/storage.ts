/**
 * Что вики помнит в браузере: свёрнутые ветки дерева и последнюю открытую
 * страницу. Удобства одного устройства — потеря не страшна, поэтому любая
 * ошибка хранилища (приватное окно, запрет cookies) просто глушится.
 */
const COLLAPSED_KEY = "wiki:collapsed";
// последняя страница — своя у каждой вики
const lastPageKey = (wikiId: string) => `wiki:last-page:${wikiId}`;

export function readCollapsed(): Set<string> {
	try {
		const raw = localStorage.getItem(COLLAPSED_KEY);
		const ids: unknown = raw ? JSON.parse(raw) : [];
		return new Set(
			Array.isArray(ids) ? ids.filter((x) => typeof x === "string") : [],
		);
	} catch {
		return new Set();
	}
}

export function writeCollapsed(ids: Set<string>): void {
	try {
		localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...ids]));
	} catch {
		// не запомнили — в следующий раз дерево откроется развёрнутым
	}
}

export function readLastPage(wikiId: string): string | null {
	try {
		return localStorage.getItem(lastPageKey(wikiId));
	} catch {
		return null;
	}
}

export function writeLastPage(wikiId: string, id: string): void {
	try {
		localStorage.setItem(lastPageKey(wikiId), id);
	} catch {
		// не запомнили — вики откроется на первой странице
	}
}
