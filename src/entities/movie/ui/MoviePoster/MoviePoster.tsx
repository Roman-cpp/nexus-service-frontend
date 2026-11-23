import { useState } from "react";
import { moviePosterUrl } from "../../lib/urls";
import type { Movie } from "../../model/movie.type";
import s from "./MoviePoster.module.css";

interface Props {
	movie: Pick<Movie, "id" | "title" | "year" | "posterVersion">;
	/** Свой адрес картинки — например, превью ещё не загруженного файла. */
	src?: string | null;
	className?: string;
}

/**
 * Постер в пропорции 2:3, а без него — заглушка: цвет от названия, название
 * и год. Постер, который не загрузился, тоже уступает заглушке, а не
 * показывает битую картинку.
 */
export function MoviePoster({ movie, src, className }: Props) {
	const url =
		src !== undefined
			? src
			: movie.posterVersion
				? moviePosterUrl(movie.id, movie.posterVersion)
				: null;
	const [failedUrl, setFailedUrl] = useState<string | null>(null);

	return (
		<span className={`${s.poster} ${className ?? ""}`} aria-hidden="true">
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
					style={{ background: posterColor(movie.title) }}
				>
					{/* lang — для переносов: у <html> язык en, и по-русски браузер их не расставит */}
					<span className={s.title} lang="ru">
						{movie.title || "Без названия"}
					</span>
					{movie.year !== null && <span className={s.year}>{movie.year}</span>}
				</span>
			)}
		</span>
	);
}

/** Цвет заглушки по названию: у одного фильма он всегда один и тот же. */
function posterColor(seed: string): string {
	let hash = 0;
	for (let i = 0; i < seed.length; i++) {
		hash = seed.charCodeAt(i) + ((hash << 5) - hash);
	}
	const hue = Math.abs(hash) % 360;
	return `linear-gradient(165deg, hsl(${hue} 38% 34%), hsl(${(hue + 30) % 360} 45% 18%))`;
}
