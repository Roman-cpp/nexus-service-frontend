import type { TrackLink, TrackSummary } from "../model/music.type";

/** «3:07», «1:02:45»; null — длительность неизвестна. */
export function formatDuration(ms: number | null | undefined): string {
	if (ms === null || ms === undefined || !Number.isFinite(ms)) return "—";
	const total = Math.max(0, Math.round(ms / 1000));
	const h = Math.floor(total / 3600);
	const m = Math.floor((total % 3600) / 60);
	const sec = String(total % 60).padStart(2, "0");
	return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** «2 ч 14 мин», «47 мин» — длина плейлиста. */
export function formatTotalDuration(ms: number): string {
	const minutes = Math.round(ms / 60_000);
	if (minutes < 60) return `${minutes} мин`;
	const h = Math.floor(minutes / 60);
	const m = minutes % 60;
	return m ? `${h} ч ${m} мин` : `${h} ч`;
}

/** «12,4 МБ» */
export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} Б`;
	const units = ["КБ", "МБ", "ГБ"];
	let value = bytes / 1024;
	let unit = 0;
	while (value >= 1024 && unit < units.length - 1) {
		value /= 1024;
		unit++;
	}
	return `${value.toLocaleString("ru-RU", { maximumFractionDigits: value < 10 ? 1 : 0 })} ${units[unit]}`;
}

/** «Исполнитель — Альбом» для подписи под названием. */
export function trackByline(track: Pick<TrackSummary, "artist" | "album">) {
	return [track.artist, track.album].filter(Boolean).join(" — ");
}

/** Известные сервисы: подпись ссылки по домену, если своей нет. */
const SERVICES: [RegExp, string][] = [
	[/(^|\.)music\.yandex\.[a-z]+$/, "Яндекс Музыка"],
	[/(^|\.)music\.youtube\.com$/, "YouTube Music"],
	[/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
	[/(^|\.)spotify\.com$/, "Spotify"],
	[/(^|\.)music\.apple\.com$/, "Apple Music"],
	[/(^|\.)soundcloud\.com$/, "SoundCloud"],
	[/(^|\.)bandcamp\.com$/, "Bandcamp"],
	[/(^|\.)deezer\.com$/, "Deezer"],
	[/(^|\.)zvuk\.com$/, "Звук"],
	[/(^|\.)(vk\.com|vk\.ru)$/, "VK Музыка"],
];

function host(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
}

/** Подпись ссылки: своя, иначе сервис по домену, иначе сам домен. */
export function linkLabel(link: TrackLink): string {
	if (link.label) return link.label;
	const h = host(link.url);
	return SERVICES.find(([re]) => re.test(h))?.[1] ?? h;
}

/** «1 трек», «3 трека», «12 треков». */
export function formatTrackCount(n: number): string {
	const mod10 = n % 10;
	const mod100 = n % 100;
	const word =
		mod10 === 1 && mod100 !== 11
			? "трек"
			: mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
				? "трека"
				: "треков";
	return `${n} ${word}`;
}
