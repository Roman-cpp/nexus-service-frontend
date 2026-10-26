/*
 * Свёрнута ли боковая панель — запоминается в браузере: это вид раскладки,
 * а не настройка аккаунта. Хранилище бывает недоступно (приватный режим) —
 * тогда панель просто открывается развёрнутой.
 */

const KEY = "layout:sidebar-collapsed";

export function readSidebarCollapsed(): boolean {
	try {
		return localStorage.getItem(KEY) === "1";
	} catch {
		return false;
	}
}

export function writeSidebarCollapsed(collapsed: boolean): void {
	try {
		if (collapsed) localStorage.setItem(KEY, "1");
		else localStorage.removeItem(KEY);
	} catch {
		// не запомнили — не беда
	}
}
