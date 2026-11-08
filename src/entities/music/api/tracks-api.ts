import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type {
	CreateTrackDTO,
	TrackListFilter,
	UpdateTrackDTO,
} from "../model/music.dto";
import type { MusicUsage, Track, TrackSummary } from "../model/music.type";
import { toTrack, toTrackBody, toTrackSummary } from "./lib/mappers";
import type { TrackPayload, TrackSummaryPayload } from "./type/type";

export async function listTracksApi(
	filter: TrackListFilter,
): Promise<TrackSummary[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<TrackSummaryPayload[]>
	>("/music/tracks", {
		params: {
			q: filter.q || undefined,
			artist: filter.artist || undefined,
			album: filter.album || undefined,
			favorite: filter.favorite ? "true" : undefined,
			has: filter.has,
			sort: filter.sort,
		},
	});
	return result.data.data.map(toTrackSummary);
}

export async function getTrackApi(id: string): Promise<Track> {
	const result = await axiosClientNexus.get<HttpSuccessResponse<TrackPayload>>(
		`/music/tracks/${id}`,
	);
	return toTrack(result.data.data);
}

export async function createTrackApi(dto: CreateTrackDTO): Promise<Track> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<TrackPayload>>(
		"/music/tracks",
		toTrackBody(dto),
	);
	return toTrack(result.data.data);
}

export async function updateTrackApi(
	id: string,
	dto: UpdateTrackDTO,
): Promise<Track> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<TrackPayload>
	>(`/music/tracks/${id}`, toTrackBody(dto));
	return toTrack(result.data.data);
}

export async function deleteTrackApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/music/tracks/${id}`);
}

/** Плеер проиграл трек достаточно, чтобы это считалось прослушиванием. */
export async function markPlayedApi(id: string): Promise<void> {
	await axiosClientNexus.post(`/music/tracks/${id}/played`);
}

/**
 * Загрузка аудио. Таймаут клиента (15 с) снят: 100 МБ по мобильной сети
 * идут минутами. durationMs сервер не проверяет — её считает браузер.
 */
export async function uploadTrackAudioApi(
	id: string,
	file: Blob,
	durationMs: number | null,
	onProgress?: (fraction: number) => void,
): Promise<Track> {
	const form = new FormData();
	form.append("file", file, "track");
	if (durationMs !== null) form.append("duration_ms", String(durationMs));
	const result = await axiosClientNexus.put<HttpSuccessResponse<TrackPayload>>(
		`/music/tracks/${id}/file`,
		form,
		{
			timeout: 0,
			headers: { "Content-Type": "multipart/form-data" },
			onUploadProgress: (e) => {
				if (onProgress && e.total) onProgress(e.loaded / e.total);
			},
		},
	);
	return toTrack(result.data.data);
}

export async function deleteTrackAudioApi(id: string): Promise<Track> {
	const result = await axiosClientNexus.delete<
		HttpSuccessResponse<TrackPayload>
	>(`/music/tracks/${id}/file`);
	return toTrack(result.data.data);
}

/** Обложка — байты картинки прямо в теле, как у книги. */
export async function uploadTrackCoverApi(
	id: string,
	cover: Blob,
): Promise<Track> {
	const result = await axiosClientNexus.put<HttpSuccessResponse<TrackPayload>>(
		`/music/tracks/${id}/cover`,
		cover,
		{ headers: { "Content-Type": cover.type || "image/jpeg" } },
	);
	return toTrack(result.data.data);
}

export async function deleteTrackCoverApi(id: string): Promise<Track> {
	const result = await axiosClientNexus.delete<
		HttpSuccessResponse<TrackPayload>
	>(`/music/tracks/${id}/cover`);
	return toTrack(result.data.data);
}

export async function getMusicUsageApi(): Promise<MusicUsage> {
	const result =
		await axiosClientNexus.get<HttpSuccessResponse<MusicUsage>>("/music/usage");
	return result.data.data;
}
