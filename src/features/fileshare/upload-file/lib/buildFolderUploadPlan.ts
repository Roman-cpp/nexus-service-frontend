export interface FolderUploadEntry {
	file: File;
	/** Путь внутри выбранной папки, включая её саму: "Photos/2024/a.jpg". */
	relativePath: string;
}

export interface FolderUploadPlan {
	/** Уникальные пути папок, от корня к листьям — родители раньше детей. */
	folderPaths: string[];
	/** Путь папки ("" — корень выбора) -> файлы, лежащие прямо в ней. */
	filesByFolder: Map<string, FolderUploadEntry[]>;
}

/**
 * Строит план создания каталогов и раскладки файлов по ним из плоского
 * списка `{file, relativePath}` (даёт и `<input webkitdirectory>`, и
 * рекурсивное чтение перетащенных папок — см. readDroppedEntries).
 */
export function buildFolderUploadPlan(
	entries: FolderUploadEntry[],
): FolderUploadPlan {
	const folderPathsSet = new Set<string>();
	const filesByFolder = new Map<string, FolderUploadEntry[]>();

	for (const entry of entries) {
		const segments = entry.relativePath.split("/").filter(Boolean);
		segments.pop(); // отбросить имя файла — остаются сегменты папок

		let path = "";
		for (const segment of segments) {
			path = path ? `${path}/${segment}` : segment;
			folderPathsSet.add(path);
		}

		const list = filesByFolder.get(path) ?? [];
		list.push(entry);
		filesByFolder.set(path, list);
	}

	// Сортировка по глубине: каталог нельзя создать раньше родителя.
	const folderPaths = Array.from(folderPathsSet).sort(
		(a, b) => a.split("/").length - b.split("/").length,
	);

	return { folderPaths, filesByFolder };
}
