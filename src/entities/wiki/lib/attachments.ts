import type { WikiAttachment } from "../model/wiki.type";

/**
 * Имя файла, на который указывает цель ссылки: `схема.png`,
 * `_attachments/схема.png`, у Markdown-ссылки — ещё и `%20` вместо пробела.
 * Obsidian с «кратчайшими» ссылками находит файл по имени, где бы он ни
 * лежал, — вики так же (сервер ищет так же: wiki.ReferencesFile).
 */
function fileName(target: string): string {
	let name = target.split(/[?#]/)[0];
	try {
		name = decodeURIComponent(name);
	} catch {
		// битая %-последовательность — берём как есть
	}
	return name.replace(/\\/g, "/").split("/").pop() ?? "";
}

/** Картинка вики по цели ссылки — без учёта регистра, как в Obsidian. */
export function findAttachment(
	attachments: readonly WikiAttachment[] | undefined,
	target: string,
): WikiAttachment | undefined {
	if (!attachments?.length) return undefined;
	const name = fileName(target).toLowerCase();
	if (!name) return undefined;
	return attachments.find((a) => a.name.toLowerCase() === name);
}

/** Текст, который вставляет картинку в страницу. */
export function attachmentEmbed(name: string): string {
	return `![[${name}]]`;
}

/**
 * Имя для картинки из буфера обмена. Браузер называет их все «image.png»,
 * и в вики выросли бы «image (2).png», «image (3).png»… Obsidian называет
 * вставленное по времени — так же и здесь, чтобы имена совпадали по виду.
 */
export function pastedFileName(file: File, now = new Date()): File {
	if (!/^image\.[a-z]+$/i.test(file.name)) return file;
	const pad = (n: number) => String(n).padStart(2, "0");
	const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
	const ext = file.name.slice(file.name.lastIndexOf("."));
	return new File([file], `Pasted image ${stamp}${ext}`, { type: file.type });
}

export function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} Б`;
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
	if (bytes < 1024 * 1024 * 1024) {
		return `${(bytes / 1024 / 1024).toFixed(1).replace(".0", "")} МБ`;
	}
	return `${(bytes / 1024 / 1024 / 1024).toFixed(1).replace(".0", "")} ГБ`;
}
