import type { PlaylistColor, TrackLink } from "../../model/music.type";

export interface MusicFilePayload {
	id: string;
	size: number;
	content_type: string;
	created_at: string;
}

export interface TrackSummaryPayload {
	id: string;
	title: string;
	artist: string;
	album: string;
	year: number | null;
	track_no: number | null;
	duration_ms: number | null;
	links: TrackLink[];
	favorite: boolean;
	has_lyrics: boolean;
	play_count: number;
	last_played_at: string | null;
	playlist_ids: string[];
	file: MusicFilePayload | null;
	cover: MusicFilePayload | null;
	created_at: string;
	updated_at: string;
}

export interface TrackPayload extends TrackSummaryPayload {
	lyrics: string;
	note: string;
}

export interface PlaylistPayload {
	id: string;
	name: string;
	description: string;
	color: PlaylistColor;
	tracks: number;
	duration_ms: number;
	covers: { track_id: string; cover_id: string }[];
}

export interface PlaylistDetailPayload extends PlaylistPayload {
	items: TrackSummaryPayload[];
}
