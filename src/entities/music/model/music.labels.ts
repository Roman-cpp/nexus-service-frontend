import type { TrackSort } from "./music.dto";
import type { PlaylistColor } from "./music.type";

export const TRACK_SORT_LABEL: Record<TrackSort, string> = {
	added: "Недавно добавленные",
	artist: "По исполнителю",
	title: "По названию",
	played: "Недавно слушали",
};

export const PLAYLIST_COLOR_LABEL: Record<PlaylistColor, string> = {
	gray: "Серый",
	blue: "Синий",
	green: "Зелёный",
	yellow: "Жёлтый",
	orange: "Оранжевый",
	red: "Красный",
	purple: "Фиолетовый",
};

/** Та же палитра, что у проектов и полок библиотеки. */
export const PLAYLIST_COLOR_VALUE: Record<PlaylistColor, string> = {
	gray: "#8a8f98",
	blue: "#3b82f6",
	green: "#22a06b",
	yellow: "#e2b203",
	orange: "#f07c2a",
	red: "#e5484d",
	purple: "#8e5cd9",
};

export const PLAYLIST_COLORS = Object.keys(
	PLAYLIST_COLOR_VALUE,
) as PlaylistColor[];

/** Как CHECK в миграции 000011 и правила DTO на сервере. */
export const TRACK_TITLE_MAX = 300;
export const TRACK_ARTIST_MAX = 300;
export const TRACK_ALBUM_MAX = 300;
export const TRACK_LINKS_MAX = 10;
export const TRACK_LINK_LABEL_MAX = 100;
export const TRACK_URL_MAX = 2000;
export const TRACK_LYRICS_MAX = 50_000;
export const TRACK_NOTE_MAX = 20_000;
export const PLAYLIST_NAME_MAX = 100;
export const PLAYLIST_DESCRIPTION_MAX = 1000;
/** Один аудиофайл — лимит gateway и сервера. */
export const TRACK_AUDIO_MAX_BYTES = 100 * 1024 * 1024;
