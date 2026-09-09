import { toast } from "@/core/toast";
import { downloadAllFileSharesApi } from "@/entities/fileshares/file";

/**
 * Начало скачивания не даёт своей обратной связи — за него отвечает
 * индикатор загрузок браузера, — поэтому тостом сообщается только неудача.
 */
export async function downloadAllFileshares(): Promise<void> {
	try {
		await downloadAllFileSharesApi();
	} catch {
		toast({ title: "Не удалось скачать архив", variant: "error" });
	}
}
