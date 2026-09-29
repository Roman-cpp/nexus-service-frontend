/**
 * Куда вернуть пользователя после входа — из параметра ?next=. Принимается
 * только путь внутри приложения: «/qr/…», но не «//evil.com» и не
 * «https://…», иначе ссылка на страницу входа превращалась бы в открытый
 * редирект на чужой сайт.
 */
export function safeNextPath(raw: string | null): string | null {
	if (!raw?.startsWith("/") || raw.startsWith("//")) return null;
	if (raw.includes("\\")) return null;
	return raw;
}
