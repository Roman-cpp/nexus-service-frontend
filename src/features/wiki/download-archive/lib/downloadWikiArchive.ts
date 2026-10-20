import { toast } from "@/core/toast";
import { downloadWikiArchiveApi } from "@/entities/wiki";

/**
 * Скачать вики (или все, без wikiId). Начало скачивания показывает браузер,
 * тост — только о неудаче. Для пунктов меню, где кнопки нет.
 */
export async function downloadWikiArchive(wikiId?: string): Promise<void> {
	try {
		await downloadWikiArchiveApi(wikiId);
	} catch {
		toast({ title: "Не удалось скачать вики", variant: "error" });
	}
}
