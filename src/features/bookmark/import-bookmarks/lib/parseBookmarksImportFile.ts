import type { BookmarksImportFile } from "../model/bookmarks-import-file.type";

export class BookmarksImportFileError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

/**
 * Формат — тот же, что отдаёт экспорт (см. export-bookmarks), но здесь он
 * разобран заново и без строгой схемы: поля непонятного вида просто
 * отбрасываются, а не валят весь импорт.
 */
export function parseBookmarksImportFile(raw: string): BookmarksImportFile {
	let json: unknown;
	try {
		json = JSON.parse(raw);
	} catch {
		throw new BookmarksImportFileError("Файл повреждён или не является JSON");
	}

	if (!isRecord(json) || !Array.isArray(json.bookmarks)) {
		throw new BookmarksImportFileError("Неверный формат файла закладок");
	}

	const groups = Array.isArray(json.groups)
		? json.groups
				.filter(
					(g): g is { name: string } =>
						isRecord(g) && typeof g.name === "string" && g.name.trim() !== "",
				)
				.map((g) => ({ name: g.name.trim() }))
		: [];

	const bookmarks = json.bookmarks
		.filter(
			(b): b is Record<string, unknown> =>
				isRecord(b) &&
				typeof b.url === "string" &&
				b.url.trim() !== "" &&
				typeof b.title === "string" &&
				b.title.trim() !== "",
		)
		.map((b) => ({
			url: (b.url as string).trim(),
			title: (b.title as string).trim(),
			description:
				typeof b.description === "string" ? b.description : undefined,
			group:
				typeof b.group === "string" && b.group.trim() !== ""
					? b.group.trim()
					: null,
			tags: Array.isArray(b.tags)
				? b.tags.filter((t): t is string => typeof t === "string")
				: [],
		}));

	if (bookmarks.length === 0) {
		throw new BookmarksImportFileError("В файле нет закладок для импорта");
	}

	return { groups, bookmarks };
}
