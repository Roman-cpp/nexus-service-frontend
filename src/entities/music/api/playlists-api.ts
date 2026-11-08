import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { PlaylistDTO } from "../model/music.dto";
import type { Playlist, PlaylistDetail } from "../model/music.type";
import { toPlaylist, toPlaylistDetail } from "./lib/mappers";
import type { PlaylistDetailPayload, PlaylistPayload } from "./type/type";

export async function listPlaylistsApi(): Promise<Playlist[]> {
	const result =
		await axiosClientNexus.get<HttpSuccessResponse<PlaylistPayload[]>>(
			"/music/playlists",
		);
	return result.data.data.map(toPlaylist);
}

export async function getPlaylistApi(id: string): Promise<PlaylistDetail> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<PlaylistDetailPayload>
	>(`/music/playlists/${id}`);
	return toPlaylistDetail(result.data.data);
}

export async function createPlaylistApi(dto: PlaylistDTO): Promise<Playlist> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<PlaylistPayload>
	>("/music/playlists", dto);
	return toPlaylist(result.data.data);
}

export async function updatePlaylistApi(
	id: string,
	dto: PlaylistDTO,
): Promise<PlaylistDetail> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<PlaylistDetailPayload>
	>(`/music/playlists/${id}`, dto);
	return toPlaylistDetail(result.data.data);
}

export async function deletePlaylistApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/music/playlists/${id}`);
}

/** Треки в плейлист; position — с какого места (с нуля), без него — в конец. */
export async function addToPlaylistApi(
	id: string,
	trackIds: string[],
	position?: number,
): Promise<PlaylistDetail> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<PlaylistDetailPayload>
	>(`/music/playlists/${id}/tracks`, { track_ids: trackIds, position });
	return toPlaylistDetail(result.data.data);
}

/** Весь новый порядок целиком. */
export async function reorderPlaylistApi(
	id: string,
	trackIds: string[],
): Promise<PlaylistDetail> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<PlaylistDetailPayload>
	>(`/music/playlists/${id}/order`, { track_ids: trackIds });
	return toPlaylistDetail(result.data.data);
}

export async function removeFromPlaylistApi(
	id: string,
	trackId: string,
): Promise<PlaylistDetail> {
	const result = await axiosClientNexus.delete<
		HttpSuccessResponse<PlaylistDetailPayload>
	>(`/music/playlists/${id}/tracks/${trackId}`);
	return toPlaylistDetail(result.data.data);
}
