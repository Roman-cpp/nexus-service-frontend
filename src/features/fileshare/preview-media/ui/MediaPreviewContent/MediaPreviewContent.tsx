import { useState } from "react";
import { getFilesharePreviewUrl } from "@/entities/fileshares/file";
import s from "./MediaPreviewContent.module.css";

export type MediaKind = "video" | "audio";

interface Props {
	token: string;
	kind: MediaKind;
}

export function MediaPreviewContent({ token, kind }: Props) {
	// Плеер тянет файл сам, ранжированными запросами, поэтому состояния
	// загрузки у нас нет — только сбой: битый файл или тип без превью (415).
	const [isFailed, setIsFailed] = useState(false);

	if (isFailed) {
		return (
			<div className={s.state}>
				{kind === "video"
					? "Браузер не смог воспроизвести это видео"
					: "Браузер не смог воспроизвести эту запись"}
			</div>
		);
	}

	const url = getFilesharePreviewUrl(token);

	return (
		<div className={s.viewport}>
			{/* preload="metadata": тянем только заголовок файла (длительность,
			    размер кадра), дальше плеер докачивает по мере просмотра.
			    Дорожек с субтитрами у нас нет — файл шарится как есть. */}
			{kind === "video" ? (
				// biome-ignore lint/a11y/useMediaCaption: субтитров у произвольной загрузки нет
				<video
					className={s.video}
					src={url}
					controls
					preload="metadata"
					onError={() => setIsFailed(true)}
				/>
			) : (
				// biome-ignore lint/a11y/useMediaCaption: субтитров у произвольной загрузки нет
				<audio
					className={s.audio}
					src={url}
					controls
					preload="metadata"
					onError={() => setIsFailed(true)}
				/>
			)}
		</div>
	);
}
