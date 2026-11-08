export { markPlayedApi, uploadTrackAudioApi } from "./api/tracks-api";
export {
	AUDIO_ACCEPT,
	isAudioFile,
	titleFromFileName,
} from "./lib/audioFile";
export {
	formatBytes,
	formatDuration,
	formatTotalDuration,
	formatTrackCount,
	linkLabel,
	trackByline,
} from "./lib/format";
export type { LyricLine, ParsedLyrics } from "./lib/lrc";
export {
	activeLineIndex,
	formatStamp,
	lyricsPlainText,
	parseLyrics,
} from "./lib/lrc";
export { trackCoverUrl, trackFileUrl } from "./lib/urls";
export type {
	CreateTrackDTO,
	PlaylistDTO,
	TrackListFilter,
	TrackSort,
	UpdateTrackDTO,
} from "./model/music.dto";
export {
	PLAYLIST_COLOR_LABEL,
	PLAYLIST_COLOR_VALUE,
	PLAYLIST_COLORS,
	PLAYLIST_DESCRIPTION_MAX,
	PLAYLIST_NAME_MAX,
	TRACK_ALBUM_MAX,
	TRACK_ARTIST_MAX,
	TRACK_AUDIO_MAX_BYTES,
	TRACK_LINK_LABEL_MAX,
	TRACK_LINKS_MAX,
	TRACK_LYRICS_MAX,
	TRACK_NOTE_MAX,
	TRACK_SORT_LABEL,
	TRACK_TITLE_MAX,
	TRACK_URL_MAX,
} from "./model/music.labels";
export type {
	CoverRef,
	MusicFileInfo,
	MusicUsage,
	Playlist,
	PlaylistColor,
	PlaylistDetail,
	Track,
	TrackLink,
	TrackSummary,
} from "./model/music.type";
export {
	musicKeys,
	useMarkPlayed,
	useMusicUsage,
	usePlaylist,
	usePlaylistMutations,
	usePlaylists,
	useStoreTrack,
	useTrack,
	useTrackMutations,
	useTracks,
} from "./store/useMusic";
export { PlaylistCover } from "./ui/PlaylistCover";
export { coverColor, TrackCover } from "./ui/TrackCover";
