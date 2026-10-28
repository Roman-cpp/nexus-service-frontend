import { useState } from "react";
import { bookCoverUrl } from "../../lib/urls";
import type { BookSummary } from "../../model/library.type";
import s from "./BookCover.module.css";

interface Props {
	book: Pick<BookSummary, "id" | "title" | "authors" | "cover">;
	className?: string;
}

/**
 * Обложка книги в пропорции 2:3, а без неё — «корешок»: цвет от названия,
 * название и первый автор. Обложка, которая не загрузилась, тоже уступает
 * заглушке, а не показывает битую картинку.
 */
export function BookCover({ book, className }: Props) {
	const url = book.cover ? bookCoverUrl(book.id, book.cover.id) : null;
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
					style={{ background: coverColor(book.title) }}
				>
					{/* lang — для переносов: у <html> язык en, и по-русски браузер их не расставит */}
					<span className={s.title} lang="ru">
						{book.title}
					</span>
					{book.authors[0] && (
						<span className={s.author}>{book.authors[0]}</span>
					)}
				</span>
			)}
		</span>
	);
}

/** Цвет заглушки по названию: у одной книги он всегда один и тот же. */
function coverColor(seed: string): string {
	let hash = 0;
	for (let i = 0; i < seed.length; i++) {
		hash = seed.charCodeAt(i) + ((hash << 5) - hash);
	}
	const hue = Math.abs(hash) % 360;
	return `linear-gradient(160deg, hsl(${hue} 42% 46%), hsl(${(hue + 24) % 360} 48% 32%))`;
}
