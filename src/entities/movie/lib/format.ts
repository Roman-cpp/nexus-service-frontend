import type { MovieLink } from "../model/movie.type";

/** Известные сервисы: подпись ссылки по домену, если своей нет. */
const SERVICES: [RegExp, string][] = [
	[/(^|\.)kinopoisk\.ru$/, "Кинопоиск"],
	[/(^|\.)ivi\.(ru|tv)$/, "Иви"],
	[/(^|\.)okko\.tv$/, "Okko"],
	[/(^|\.)wink\.ru$/, "Wink"],
	[/(^|\.)start\.ru$/, "Start"],
	[/(^|\.)premier\.one$/, "Premier"],
	[/(^|\.)kion\.ru$/, "Kion"],
	[/(^|\.)more\.tv$/, "more.tv"],
	[/(^|\.)rutube\.ru$/, "Rutube"],
	[/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
	[/(^|\.)(vk\.com|vk\.ru|vkvideo\.ru)$/, "VK Видео"],
	[/(^|\.)netflix\.com$/, "Netflix"],
	[/(^|\.)primevideo\.com$/, "Prime Video"],
	[/(^|\.)(disneyplus\.com)$/, "Disney+"],
	[/(^|\.)(max\.com|hbomax\.com)$/, "Max"],
	[/(^|\.)tv\.apple\.com$/, "Apple TV"],
	[/(^|\.)imdb\.com$/, "IMDb"],
	[/(^|\.)letterboxd\.com$/, "Letterboxd"],
];

function host(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
}

/** Подпись ссылки: своя, иначе сервис по домену, иначе сам домен. */
export function movieLinkLabel(link: MovieLink): string {
	if (link.label) return link.label;
	const h = host(link.url);
	return SERVICES.find(([re]) => re.test(h))?.[1] ?? h;
}

/** «1 фильм», «3 фильма», «12 фильмов». */
export function formatMovieCount(n: number): string {
	const mod10 = n % 10;
	const mod100 = n % 100;
	const word =
		mod10 === 1 && mod100 !== 11
			? "фильм"
			: mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
				? "фильма"
				: "фильмов";
	return `${n} ${word}`;
}
