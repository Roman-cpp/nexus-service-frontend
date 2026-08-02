export interface DroppedFiles {
	files: File[];
	/** Каталоги загружать нельзя — считаем их, чтобы предупредить пользователя. */
	skippedDirectories: number;
}

/**
 * Достаёт файлы из события drop.
 * `getAsFile` обязан вызываться синхронно внутри обработчика — после выхода
 * из него DataTransfer очищается браузером.
 */
export function extractDroppedFiles(dataTransfer: DataTransfer): DroppedFiles {
	const items = Array.from(dataTransfer.items ?? []);

	if (items.length === 0) {
		return { files: Array.from(dataTransfer.files), skippedDirectories: 0 };
	}

	const files: File[] = [];
	let skippedDirectories = 0;

	for (const item of items) {
		if (item.kind !== "file") continue;

		// Единственный способ отличить папку от файла до чтения содержимого.
		const entry = item.webkitGetAsEntry?.();
		if (entry && !entry.isFile) {
			skippedDirectories++;
			continue;
		}

		const file = item.getAsFile();
		if (file) files.push(file);
	}

	return { files, skippedDirectories };
}
