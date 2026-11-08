import type { UpdateTrackDTO } from "../../model/music.dto";
import type {
	MusicFileInfo,
	Playlist,
	PlaylistDetail,
	Track,
	TrackSummary,
} from "../../model/music.type";
import type {
	MusicFilePayload,
	PlaylistDetailPayload,
	PlaylistPayload,
	TrackPayload,
	TrackSummaryPayload,
} from "../type/type";

function toFile(p: MusicFilePayload | null): MusicFileInfo | null {
	return (
		p && {
			id: p.id,
			size: p.size,
			contentType: p.content_type,
			createdAt: p.created_at,
		}
	);
}

export function toTrackSummary(p: TrackSummaryPayload): TrackSummary {
	return {
		id: p.id,
		title: p.title,
		artist: p.artist,
		album: p.album,
		year: p.year,
		trackNo: p.track_no,
		durationMs: p.duration_ms,
		links: p.links,
		favorite: p.favorite,
		hasLyrics: p.has_lyrics,
		playCount: p.play_count,
		lastPlayedAt: p.last_played_at,
		playlistIds: p.playlist_ids,
		file: toFile(p.file),
		cover: toFile(p.cover),
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

export function toTrack(p: TrackPayload): Track {
	return { ...toTrackSummary(p), lyrics: p.lyrics, note: p.note };
}

export function toPlaylist(p: PlaylistPayload): Playlist {
	return {
		id: p.id,
		name: p.name,
		description: p.description,
		color: p.color,
		tracks: p.tracks,
		durationMs: p.duration_ms,
		covers: p.covers.map((c) => ({ trackId: c.track_id, coverId: c.cover_id })),
	};
}

export function toPlaylistDetail(p: PlaylistDetailPayload): PlaylistDetail {
	return { ...toPlaylist(p), items: p.items.map(toTrackSummary) };
}

/** Тело POST/PATCH трека: undefined в JSON не попадает — сервер поле не трогает. */
export function toTrackBody(dto: UpdateTrackDTO) {
	return {
		title: dto.title,
		artist: dto.artist,
		album: dto.album,
		year: dto.year,
		track_no: dto.trackNo,
		duration_ms: dto.durationMs,
		links: dto.links,
		lyrics: dto.lyrics,
		note: dto.note,
		favorite: dto.favorite,
		playlist_ids: dto.playlistIds,
	};
}
