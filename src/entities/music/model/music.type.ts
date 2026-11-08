export type PlaylistColor =
	| "gray"
	| "blue"
	| "green"
	| "yellow"
	| "orange"
	| "red"
	| "purple";

/** Ссылка на трек в стороннем сервисе; подпись необязательна. */
export interface TrackLink {
	url: string;
	label: string;
}

/** Сведения о файле. id меняется при каждой замене — годится в ключ кеша. */
export interface MusicFileInfo {
	id: string;
	size: number;
	/** тип по содержимому: audio/mpeg, audio/flac… */
	contentType: string;
	createdAt: string;
}

/** Трек в списке: без слов и заметки. */
export interface TrackSummary {
	id: string;
	title: string;
	artist: string;
	album: string;
	year: number | null;
	trackNo: number | null;
	durationMs: number | null;
	links: TrackLink[];
	favorite: boolean;
	hasLyrics: boolean;
	playCount: number;
	lastPlayedAt: string | null;
	playlistIds: string[];
	/** аудиофайл; null — только ссылки или вообще ничего */
	file: MusicFileInfo | null;
	cover: MusicFileInfo | null;
	createdAt: string;
	updatedAt: string;
}

export interface Track extends TrackSummary {
	/** простой текст или LRC с таймкодами */
	lyrics: string;
	/** Markdown */
	note: string;
}

/** Обложка трека для коллажа плейлиста. */
export interface CoverRef {
	trackId: string;
	coverId: string;
}

export interface Playlist {
	id: string;
	name: string;
	description: string;
	color: PlaylistColor;
	/** сколько треков */
	tracks: number;
	durationMs: number;
	covers: CoverRef[];
}

export interface PlaylistDetail extends Playlist {
	/** треки по порядку плейлиста */
	items: TrackSummary[];
}

/** Место под файлы музыки, байты. */
export interface MusicUsage {
	used: number;
	limit: number;
}
