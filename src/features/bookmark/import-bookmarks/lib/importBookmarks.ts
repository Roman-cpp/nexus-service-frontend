import { createBookmarkApi } from "@/entities/bookmark/bookmark";
import { createGroupApi, listGroupsApi } from "@/entities/bookmark/group";
import type { BookmarksImportFile } from "../model/bookmarks-import-file.type";

export interface ImportBookmarksResult {
	createdBookmarks: number;
	createdGroups: number;
	failedBookmarks: number;
}

/**
 * Каталоги сопоставляются по имени, а не по id из файла: id из чужого
 * экспорта ничего не значит в текущем аккаунте. Совпавшие по имени каталоги
 * переиспользуются, остальные создаются заново.
 */
export async function importBookmarks(
	file: BookmarksImportFile,
): Promise<ImportBookmarksResult> {
	const existingGroups = await listGroupsApi();
	const groupIdByName = new Map(existingGroups.data.map((g) => [g.name, g.id]));

	/*
	 * Берём и явный список каталогов из файла (в нём есть пустые, без единой
	 * закладки), и имена, встреченные у закладок — на случай файла, собранного
	 * вручную без секции `groups`.
	 */
	const neededGroupNames = new Set([
		...file.groups.map((g) => g.name),
		...file.bookmarks
			.map((b) => b.group)
			.filter((name): name is string => name !== null),
	]);

	let createdGroups = 0;
	for (const name of neededGroupNames) {
		if (groupIdByName.has(name)) continue;
		const result = await createGroupApi({ name });
		groupIdByName.set(name, result.data.id);
		createdGroups++;
	}

	let createdBookmarks = 0;
	let failedBookmarks = 0;

	for (const bm of file.bookmarks) {
		try {
			await createBookmarkApi({
				url: bm.url,
				title: bm.title,
				description: bm.description,
				groupId: bm.group ? groupIdByName.get(bm.group) : undefined,
				tags: bm.tags,
			});
			createdBookmarks++;
		} catch {
			failedBookmarks++;
		}
	}

	return { createdBookmarks, createdGroups, failedBookmarks };
}
