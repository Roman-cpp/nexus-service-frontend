import { toast } from "@/core/toast";
import { getFileshareDownloadUrl } from "@/entities/fileshares/file";
import { copyToClipboard } from "./copyToClipboard";

/**
 * Кладёт публичную ссылку на файл в буфер обмена и сообщает результат тостом.
 *
 * Это функция, а не компонент-кнопка: действие вызывается из контекстного меню,
 * которое закрывается сразу после выбора пункта, — подписи «Скопировано» там
 * негде показать, обратная связь остаётся только на тосте.
 */
export async function copyFileshareLink(token: string): Promise<void> {
	const url = getFileshareDownloadUrl(token);

	if (!(await copyToClipboard(url))) {
		// показываем саму ссылку: скопировать её руками — единственное,
		// что остаётся, если буфер недоступен
		toast({
			title: "Не удалось скопировать",
			description: url,
			variant: "error",
		});
		return;
	}

	toast({
		title: "Ссылка скопирована",
		description: "Файл скачает любой, у кого есть эта ссылка.",
		variant: "success",
	});
}
