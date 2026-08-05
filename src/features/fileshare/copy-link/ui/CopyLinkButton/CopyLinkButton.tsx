import { useEffect, useState } from "react";
import { toast } from "@/core/toast";
import { getFileshareDownloadUrl } from "@/entities/fileshares/file";
import { copyToClipboard } from "../../lib/copyToClipboard";
import s from "./CopyLinkButton.module.css";

interface Props {
	/** Токен шары — из него собирается публичная ссылка. */
	token: string;
	className?: string;
}

/** Сколько держать подпись «Скопировано» перед возвратом к исходной. */
const COPIED_RESET_MS = 2000;

export function CopyLinkButton({ token, className }: Props) {
	const [copied, setCopied] = useState(false);

	// Кнопка живёт только у выделенной карточки, поэтому снятие выделения
	// размонтирует её вместе с таймером — снимаем его в cleanup.
	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), COPIED_RESET_MS);
		return () => clearTimeout(timer);
	}, [copied]);

	async function handleClick(e: React.MouseEvent) {
		// Клик по карточке открывает файл: копирование не должно попутно
		// поднимать превью или запускать скачивание.
		e.stopPropagation();

		const url = getFileshareDownloadUrl(token);

		if (!(await copyToClipboard(url))) {
			// Показываем саму ссылку: скопировать руками — единственное, что
			// остаётся, если буфер недоступен.
			toast({
				title: "Не удалось скопировать",
				description: url,
				variant: "error",
			});
			return;
		}

		setCopied(true);
		toast({
			title: "Ссылка скопирована",
			description: "Файл скачает любой, у кого есть эта ссылка.",
			variant: "success",
		});
	}

	return (
		<button
			type="button"
			className={className ?? s.button}
			onClick={handleClick}
		>
			{copied ? "Скопировано" : "Копировать ссылку"}
		</button>
	);
}
