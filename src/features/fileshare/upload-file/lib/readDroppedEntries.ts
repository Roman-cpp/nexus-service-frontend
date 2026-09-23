import type { FolderUploadEntry } from "./buildFolderUploadPlan";

function readAllDirectoryEntries(
	reader: FileSystemDirectoryReader,
): Promise<FileSystemEntry[]> {
	return new Promise((resolve, reject) => {
		const all: FileSystemEntry[] = [];

		// readEntries отдаёт не больше ~100 записей за вызов (ограничение
		// спецификации) — читаем, пока не придёт пустой батч.
		const readBatch = () => {
			reader.readEntries((batch) => {
				if (batch.length === 0) {
					resolve(all);
					return;
				}
				all.push(...batch);
				readBatch();
			}, reject);
		};
		readBatch();
	});
}

function readFile(entry: FileSystemFileEntry): Promise<File> {
	return new Promise((resolve, reject) => entry.file(resolve, reject));
}

async function walk(
	entry: FileSystemEntry,
	pathPrefix: string,
	out: FolderUploadEntry[],
): Promise<void> {
	if (entry.isFile) {
		const file = await readFile(entry as FileSystemFileEntry);
		out.push({ file, relativePath: `${pathPrefix}${entry.name}` });
		return;
	}
	if (entry.isDirectory) {
		const reader = (entry as FileSystemDirectoryEntry).createReader();
		const children = await readAllDirectoryEntries(reader);
		for (const child of children) {
			await walk(child, `${pathPrefix}${entry.name}/`, out);
		}
	}
}

/**
 * Рекурсивно читает содержимое перетащенных папок (включая вложенные) в
 * плоский список файлов с относительными путями.
 *
 * `webkitGetAsEntry()` обязан вызываться синхронно в обработчике drop (см.
 * extractDroppedFiles) — сюда передаются уже полученные entry, само чтение
 * содержимого асинхронное.
 */
export async function readDroppedEntries(
	directories: FileSystemEntry[],
): Promise<FolderUploadEntry[]> {
	const out: FolderUploadEntry[] = [];
	for (const entry of directories) {
		await walk(entry, "", out);
	}
	return out;
}
