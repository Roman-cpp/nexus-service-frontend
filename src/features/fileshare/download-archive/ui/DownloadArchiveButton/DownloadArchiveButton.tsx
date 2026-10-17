import { useState } from "react";
import { downloadAllFileshares } from "../../lib/downloadAllFileshares";

interface Props {
	className?: string;
}

/** Весь «Диск» одним ZIP-архивом, с папками. */
export function DownloadArchiveButton({ className }: Props) {
	const [isDownloading, setIsDownloading] = useState(false);

	async function handleClick() {
		setIsDownloading(true);
		try {
			await downloadAllFileshares();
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
		>
			{isDownloading ? "Скачиваю…" : "Скачать ZIP"}
		</button>
	);
}
