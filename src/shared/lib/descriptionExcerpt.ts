/**
 * Описания задач и проектов — Markdown. В строке списка и на карточке нужна
 * одна строка обычного текста: первая непустая строка без разметки —
 * заголовков, маркеров списков, выделения, ссылок.
 */
export function descriptionExcerpt(markdown: string): string {
	let inFence = false;
	for (const raw of markdown.split("\n")) {
		// блок кода пропускается целиком — это не текст описания
		if (/^\s*(```|~~~)/.test(raw)) {
			inFence = !inFence;
			continue;
		}
		if (inFence) continue;
		const line = raw
			.replace(/^\s*(#{1,6}\s+|>\s*|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+)/, "")
			.replace(/!?\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
			.replace(/!?\[\[([^\]]+)\]\]/g, "$1")
			.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
			.replace(/(\*\*|__|~~|==|`)/g, "")
			.replace(/(^|\s)[*_](\S)/g, "$1$2")
			.replace(/(\S)[*_](\s|$)/g, "$1$2")
			.trim();
		// разделители — не текст
		if (line && !/^(-{3,}|\*{3,}|_{3,})$/.test(line)) return line;
	}
	return "";
}
