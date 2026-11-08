import type { PlaylistColor, TrackLink } from "./music.type";

export interface CreateTrackDTO {
	title: string;
	artist?: string;
	album?: string;
	year?: number | null;
	trackNo?: number | null;
	durationMs?: number | null;
	links?: TrackLink[];
	lyrics?: string;
	note?: string;
	favorite?: boolean;
	playlistIds?: string[];
}

/**
 * Частичная правка: undefined — не трогать; null у года, номера и
 * длительности — очистить.
 */
export type UpdateTrackDTO = Partial<CreateTrackDTO>;

export interface PlaylistDTO {
	name?: string;
	description?: string;
	color?: PlaylistColor;
}

export type TrackSort = "added" | "title" | "artist" | "played";

/** Фильтр списка. Пустые поля — без фильтра. */
export interface TrackListFilter {
	q?: string;
	artist?: string;
	album?: string;
	favorite?: boolean;
	has?: "file" | "link" | "lyrics";
	sort?: TrackSort;
}
