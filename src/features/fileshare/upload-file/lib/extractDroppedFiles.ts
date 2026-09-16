export interface DroppedContent {
	files: File[];
	/** Перетащенные папки как FileSystemEntry — читаются рекурсивно отдельно
	 * (см. readDroppedEntries), т.к. чтение содержимого асинхронное. */
	directories: FileSystemEntry[];
}

/**
 * Достаёт файлы и папки из события drop.
 * `getAsFile`/`webkitGetAsEntry` обязаны вызываться синхронно внутри
 * обработчика — после выхода из него DataTransfer очищается браузером.
 */
export function extractDroppedFiles(
	dataTransfer: DataTransfer,
): DroppedContent {
	const items = Array.from(dataTransfer.items ?? []);

	if (items.length === 0) {
		return { files: Array.from(dataTransfer.files), directories: [] };
	}

	const files: File[] = [];
	const directories: FileSystemEntry[] = [];

	for (const item of items) {
		if (item.kind !== "file") continue;

		// Единственный способ отличить папку от файла до чтения содержимого.
		const entry = item.webkitGetAsEntry?.();
		if (entry?.isDirectory) {
			directories.push(entry);
			continue;
		}

		const file = item.getAsFile();
		if (file) files.push(file);
	}

	return { files, directories };
}
