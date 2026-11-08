/** Что удалось узнать о треке из его файла. Пустые поля — тегов нет. */
export interface AudioFileInfo {
	title: string;
	artist: string;
	album: string;
	year: number | null;
	trackNo: number | null;
	durationMs: number | null;
	/** слова из тегов: LRC, если в файле синхронные, иначе текст */
	lyrics: string;
	cover: Blob | null;
}

/**
 * Теги аудиофайла (ID3, Vorbis, MP4): название, исполнитель, альбом,
 * обложка, слова. music-metadata грузится лениво — только когда файл
 * выбран. Не разобралось — длительность хотя бы через <audio>, а поля
 * пустые: файл всё равно можно загрузить.
 */
export async function readAudioFile(file: Blob): Promise<AudioFileInfo> {
	const info: AudioFileInfo = {
		title: "",
		artist: "",
		album: "",
		year: null,
		trackNo: null,
		durationMs: null,
		lyrics: "",
		cover: null,
	};
	try {
		const { parseBlob } = await import("music-metadata");
		const meta = await parseBlob(file, { duration: false });
		const c = meta.common;
		info.title = c.title?.trim() ?? "";
		info.artist = (c.artist ?? c.artists?.join(", ") ?? "").trim();
		info.album = c.album?.trim() ?? "";
		info.year = c.year && c.year > 0 && c.year <= 3000 ? c.year : null;
		info.trackNo = c.track.no && c.track.no > 0 ? c.track.no : null;
		if (meta.format.duration) {
			info.durationMs = Math.round(meta.format.duration * 1000);
		}
		const picture = c.picture?.[0];
		if (picture) {
			info.cover = new Blob([picture.data as Uint8Array<ArrayBuffer>], {
				type: picture.format,
			});
		}
		info.lyrics =
			lyricsFromTags(c.lyrics ?? []) || lyricsFromNative(meta.native);
	} catch {
		// битые или незнакомые теги — не повод не загрузить файл
	}
	if (info.durationMs === null) info.durationMs = await probeDuration(file);
	return info;
}

type LyricsTag = {
	text?: string;
	syncText: { text: string; timestamp?: number }[];
};

/** Синхронные слова — в LRC, чтобы их понял плеер; иначе обычный текст. */
function lyricsFromTags(tags: LyricsTag[]): string {
	const synced = tags.find((t) => t.syncText.length > 0);
	if (synced) {
		return synced.syncText
			.map((l) => `${stamp(l.timestamp ?? 0)}${l.text}`)
			.join("\n");
	}
	return tags.find((t) => t.text?.trim())?.text?.trim() ?? "";
}

/** Имена тегов, в которые теггеры кладут слова мимо стандартного USLT. */
const LYRICS_TAG = /^(TXXX:)?(USLT|LYRICS|UNSYNCED ?LYRICS|SYNCED ?LYRICS)$/i;

/**
 * Слова из нестандартных тегов: foobar2000 пишет TXXX:UNSYNCEDLYRICS,
 * ffmpeg — TXXX:USLT, кто-то — TXXX:LYRICS. music-metadata их в
 * common.lyrics не переносит.
 */
function lyricsFromNative(
	native: Record<string, { id: string; value: unknown }[]>,
): string {
	for (const tags of Object.values(native)) {
		for (const tag of tags) {
			if (LYRICS_TAG.test(tag.id) && typeof tag.value === "string") {
				const text = tag.value.trim();
				if (text) return text;
			}
		}
	}
	return "";
}

function stamp(ms: number): string {
	const cs = Math.round(ms / 10);
	const m = String(Math.floor(cs / 6000)).padStart(2, "0");
	const s = String(Math.floor((cs % 6000) / 100)).padStart(2, "0");
	return `[${m}:${s}.${String(cs % 100).padStart(2, "0")}]`;
}

/** Длительность через <audio>; null — браузер формат не знает. */
function probeDuration(file: Blob): Promise<number | null> {
	return new Promise((resolve) => {
		const url = URL.createObjectURL(file);
		const audio = new Audio();
		const done = (value: number | null) => {
			URL.revokeObjectURL(url);
			audio.removeAttribute("src");
			resolve(value);
		};
		audio.preload = "metadata";
		audio.onloadedmetadata = () =>
			done(
				Number.isFinite(audio.duration)
					? Math.round(audio.duration * 1000)
					: null,
			);
		audio.onerror = () => done(null);
		setTimeout(() => done(null), 5000);
		audio.src = url;
	});
}

/** Сыграет ли браузер этот тип: «maybe»/«probably» — да. */
export function canPlayAudio(contentType: string): boolean {
	if (typeof document === "undefined") return true;
	return document.createElement("audio").canPlayType(contentType) !== "";
}
