import { type ReactNode, useState } from "react";
import { downloadWikiArchive } from "../../lib/downloadWikiArchive";

interface Props {
	/** Вики, которую скачать; без него — все вики разом, папка на вики. */
	wikiId?: string;
	className?: string;
	/** Подпись кнопки; по умолчанию «Скачать ZIP». */
	children?: ReactNode;
	title?: string;
}

/**
 * Вики одним ZIP — готовое хранилище Obsidian (или все вики, папка на
 * каждую). Начало скачивания показывает браузер, тост — только о неудаче.
 */
export function DownloadWikiButton({
	wikiId,
	className,
	children,
	title,
}: Props) {
	const [isDownloading, setIsDownloading] = useState(false);

	async function handleClick() {
		setIsDownloading(true);
		try {
			await downloadWikiArchive(wikiId);
		} finally {
			setIsDownloading(false);
		}
	}

	return (
		<button
			type="button"
			className={className}
			onClick={handleClick}
			disabled={isDownloading}
			title={title}
		>
			{isDownloading ? "Скачиваю…" : (children ?? "Скачать ZIP")}
		</button>
	);
}
