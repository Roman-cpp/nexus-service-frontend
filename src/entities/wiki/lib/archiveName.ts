/**
 * Название вики из имени файла архива — как его выведет сервер: без «.zip»
 * и без даты, которую дописывает выгрузка («Работа-2026-10-17.zip» →
 * «Работа»). Для подсказки в поле до отправки.
 */
export function archiveName(fileName: string): string {
	return fileName
		.replace(/\.zip$/i, "")
		.replace(/-\d{4}-\d{2}-\d{2}$/, "")
		.replace(/[/\\:*?"<>|#^[\]]/g, "-")
		.trim()
		.replace(/^\.+/, "");
}
