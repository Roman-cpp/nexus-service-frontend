/** Так же, как на сервере: из названия получается имя файла в архиве. */
export const MAX_TITLE_LENGTH = 200;
/** Название вики: из него получается папка в общем архиве. */
export const MAX_WIKI_NAME_LENGTH = 100;
export const MAX_WIKI_DESCRIPTION_LENGTH = 500;

const FORBIDDEN = /[/\\:*?"<>|#^[\]]/;

/** Пробельное схлопывается в один пробел — как хранит сервер. */
export function normalizeTitle(title: string): string {
	return title.trim().split(/\s+/).filter(Boolean).join(" ");
}

/**
 * Проверка до запроса — чтобы подсказать сразу, а не после ответа сервера.
 * Сервер проверяет то же самое; null — название годится.
 */
export function titleError(
	title: string,
	maxLength = MAX_TITLE_LENGTH,
): string | null {
	const normalized = normalizeTitle(title);
	if (!normalized) return "Название обязательно";
	if ([...normalized].length > maxLength) {
		return `Не длиннее ${maxLength} символов`;
	}
	if (FORBIDDEN.test(normalized)) {
		return 'Нельзя использовать символы / \\ : * ? " < > | # ^ [ ]';
	}
	if (normalized.startsWith(".")) return "Название не может начинаться с точки";
	return null;
}
