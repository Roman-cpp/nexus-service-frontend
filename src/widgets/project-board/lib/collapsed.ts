/*
 * Свёрнутые темы запоминаются в браузере, по проекту: это вид страницы, а не
 * данные проекта. «Без темы» — ключ NO_TOPIC. Хранилище бывает недоступно
 * (приватный режим) — тогда темы просто не запоминаются.
 */

export const NO_TOPIC = "__none__";

const key = (projectId: string) => `projects:collapsed:${projectId}`;

export function readCollapsed(projectId: string): Set<string> {
	try {
		const raw = localStorage.getItem(key(projectId));
		const ids: unknown = raw ? JSON.parse(raw) : [];
		return new Set(
			Array.isArray(ids) ? ids.filter((x) => typeof x === "string") : [],
		);
	} catch {
		return new Set();
	}
}

export function writeCollapsed(projectId: string, ids: Set<string>): void {
	try {
		if (ids.size === 0) localStorage.removeItem(key(projectId));
		else localStorage.setItem(key(projectId), JSON.stringify([...ids]));
	} catch {
		// не запомнили — не беда
	}
}
