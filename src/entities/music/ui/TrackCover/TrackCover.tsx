import { useState } from "react";
import { trackCoverUrl } from "../../lib/urls";
import type { TrackSummary } from "../../model/music.type";
import s from "./TrackCover.module.css";

interface Props {
	track: Pick<TrackSummary, "id" | "title" | "cover">;
	className?: string;
}

/**
 * Квадратная обложка трека, а без неё — нота на цветном фоне: цвет от
 * названия. Обложка, которая не загрузилась, тоже уступает заглушке.
 */
export function TrackCover({ track, className }: Props) {
	const url = track.cover ? trackCoverUrl(track.id, track.cover.id) : null;
	const [failedUrl, setFailedUrl] = useState<string | null>(null);

	return (
		<span className={`${s.cover} ${className ?? ""}`} aria-hidden="true">
			{url && failedUrl !== url ? (
				<img
					src={url}
					alt=""
					className={s.image}
					loading="lazy"
					onError={() => setFailedUrl(url)}
				/>
			) : (
				<span
					className={s.placeholder}
					style={{ background: coverColor(track.title) }}
				>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M6 12V3.5l7-1.5V10.5" />
						<circle cx="4.5" cy="12" r="1.8" />
						<circle cx="11.5" cy="10.5" r="1.8" />
					</svg>
				</span>
			)}
		</span>
	);
}

/** Цвет заглушки по названию: у одного трека он всегда один и тот же. */
export function coverColor(seed: string): string {
	let hash = 0;
	for (let i = 0; i < seed.length; i++) {
		hash = seed.charCodeAt(i) + ((hash << 5) - hash);
	}
	const hue = Math.abs(hash) % 360;
	return `linear-gradient(150deg, hsl(${hue} 45% 52%), hsl(${(hue + 32) % 360} 50% 34%))`;
}
