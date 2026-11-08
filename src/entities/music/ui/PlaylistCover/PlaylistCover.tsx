import { trackCoverUrl } from "../../lib/urls";
import { PLAYLIST_COLOR_VALUE } from "../../model/music.labels";
import type { Playlist } from "../../model/music.type";
import s from "./PlaylistCover.module.css";

interface Props {
	playlist: Pick<Playlist, "name" | "color" | "covers">;
	className?: string;
}

/**
 * Обложка плейлиста — коллаж из обложек первых треков: четыре — сеткой,
 * меньше — одна первая. Без обложек — цвет плейлиста и первая буква.
 */
export function PlaylistCover({ playlist, className }: Props) {
	const covers = playlist.covers;
	const color = PLAYLIST_COLOR_VALUE[playlist.color];
	return (
		<span
			className={`${s.cover} ${covers.length >= 4 ? s.grid : ""} ${className ?? ""}`}
			style={{ background: color }}
			aria-hidden="true"
		>
			{covers.length === 0 ? (
				<span className={s.letter}>
					{playlist.name.trim().charAt(0).toUpperCase() || "♪"}
				</span>
			) : (
				(covers.length >= 4 ? covers.slice(0, 4) : covers.slice(0, 1)).map(
					(c) => (
						<img
							key={c.trackId}
							src={trackCoverUrl(c.trackId, c.coverId)}
							alt=""
							loading="lazy"
							className={s.image}
						/>
					),
				)
			)}
		</span>
	);
}
