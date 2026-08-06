/**
 * Копирует строку в буфер обмена, возвращая признак успеха.
 *
 * Clipboard API доступен только в secure context — по HTTPS и на localhost.
 * Прод и локальная разработка это покрывают, а вот фронт, открытый по голому
 * http на IP машины, — нет: там `navigator.clipboard` просто отсутствует.
 * Поэтому оставлен запасной путь через execCommand: он объявлен устаревшим,
 * но остаётся единственным работающим вариантом в insecure context.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
	if (window.isSecureContext && navigator.clipboard) {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			// Пользователь мог отклонить доступ к буферу — не сдаёмся,
			// а пробуем запасной путь ниже.
		}
	}

	const area = document.createElement("textarea");
	area.value = text;
	// readonly и вынос за экран: иначе страница прыгает к полю, а на iOS
	// поверх неё поднимается клавиатура.
	area.setAttribute("readonly", "");
	area.style.position = "fixed";
	area.style.top = "-9999px";
	document.body.appendChild(area);
	area.select();

	try {
		return document.execCommand("copy");
	} catch {
		return false;
	} finally {
		document.body.removeChild(area);
	}
}
