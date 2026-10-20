/** Заголовок статьи для оглавления. */
export interface WikiHeading {
	id: string;
	text: string;
	level: number;
}

/**
 * Якорь заголовка: нижний регистр, всё, кроме букв, цифр, пробела и дефиса,
 * выбрасывается, пробелы — в дефисы. Буквы любого алфавита сохраняются:
 * «## Установка» → «установка». Так же Obsidian и GitHub строят ссылку
 * на заголовок, и [[Страница#Заголовок]] потом попадёт сюда же.
 */
export function slugify(text: string): string {
	return text
		.trim()
		.toLowerCase()
		.replace(/[^\p{L}\p{N}\s-]/gu, "")
		.replace(/\s/g, "-");
}

/**
 * Одинаковые заголовки получают «-1», «-2»…: иначе оглавление вело бы
 * все к первому из них.
 */
export function createSlugger(): (text: string) => string {
	const seen = new Map<string, number>();
	return (text) => {
		const base = slugify(text) || "section";
		const count = seen.get(base) ?? 0;
		seen.set(base, count + 1);
		return count === 0 ? base : `${base}-${count}`;
	};
}
