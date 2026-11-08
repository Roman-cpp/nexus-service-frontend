import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	addToPlaylistApi,
	createPlaylistApi,
	deletePlaylistApi,
	getPlaylistApi,
	listPlaylistsApi,
	removeFromPlaylistApi,
	reorderPlaylistApi,
	updatePlaylistApi,
} from "../api/playlists-api";
import {
	createTrackApi,
	deleteTrackApi,
	deleteTrackAudioApi,
	deleteTrackCoverApi,
	getMusicUsageApi,
	getTrackApi,
	listTracksApi,
	markPlayedApi,
	updateTrackApi,
	uploadTrackCoverApi,
} from "../api/tracks-api";
import type {
	PlaylistDTO,
	TrackListFilter,
	UpdateTrackDTO,
} from "../model/music.dto";
import type { PlaylistDetail, Track } from "../model/music.type";

// Query Keys — иерархия: сущность → тип → параметры
export const musicKeys = {
	all: ["music"] as const,
	lists: () => [...musicKeys.all, "list"] as const,
	list: (filter: TrackListFilter) => [...musicKeys.lists(), filter] as const,
	detail: (id: string) => [...musicKeys.all, "detail", id] as const,
	playlists: () => [...musicKeys.all, "playlists"] as const,
	playlist: (id: string) => [...musicKeys.playlists(), id] as const,
	usage: () => [...musicKeys.all, "usage"] as const,
};

export function useTracks(filter: TrackListFilter) {
	return useQuery({
		queryKey: musicKeys.list(filter),
		queryFn: () => listTracksApi(filter),
		// поиск печатается по букве: старый список остаётся до нового ответа
		placeholderData: (prev) => prev,
	});
}

/** Пустой id — запрос не идёт. */
export function useTrack(id: string) {
	return useQuery({
		queryKey: musicKeys.detail(id),
		queryFn: () => getTrackApi(id),
		enabled: id !== "",
	});
}

export function usePlaylists() {
	return useQuery({
		queryKey: musicKeys.playlists(),
		queryFn: listPlaylistsApi,
	});
}

export function usePlaylist(id: string) {
	return useQuery({
		queryKey: musicKeys.playlist(id),
		queryFn: () => getPlaylistApi(id),
		enabled: id !== "",
	});
}

export function useMusicUsage() {
	return useQuery({ queryKey: musicKeys.usage(), queryFn: getMusicUsageApi });
}

/**
 * Кладёт свежий трек в кеш страницы и перечитывает списки и плейлисты: в
 * них трек показан карточкой, а у плейлистов — счётчики и обложки.
 */
export function useStoreTrack() {
	const queryClient = useQueryClient();
	return (track: Track, { files = false } = {}) => {
		queryClient.setQueryData(musicKeys.detail(track.id), track);
		queryClient.invalidateQueries({ queryKey: musicKeys.lists() });
		queryClient.invalidateQueries({ queryKey: musicKeys.playlists() });
		if (files) {
			queryClient.invalidateQueries({ queryKey: musicKeys.usage() });
		}
	};
}

export function useTrackMutations() {
	const queryClient = useQueryClient();
	const storeTrack = useStoreTrack();

	const createTrack = useMutation({
		mutationFn: createTrackApi,
		onSuccess: (track) => storeTrack(track),
	});

	const updateTrack = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateTrackDTO }) =>
			updateTrackApi(id, dto),
		onSuccess: (track) => storeTrack(track),
	});

	const deleteTrack = useMutation({
		mutationFn: (id: string) => deleteTrackApi(id),
		onSuccess: (_data, id) => {
			queryClient.removeQueries({ queryKey: musicKeys.detail(id) });
			queryClient.invalidateQueries({ queryKey: musicKeys.lists() });
			queryClient.invalidateQueries({ queryKey: musicKeys.playlists() });
			queryClient.invalidateQueries({ queryKey: musicKeys.usage() });
		},
	});

	const deleteAudio = useMutation({
		mutationFn: (id: string) => deleteTrackAudioApi(id),
		onSuccess: (track) => storeTrack(track, { files: true }),
	});

	const uploadCover = useMutation({
		mutationFn: ({ id, cover }: { id: string; cover: Blob }) =>
			uploadTrackCoverApi(id, cover),
		onSuccess: (track) => storeTrack(track, { files: true }),
	});

	const deleteCover = useMutation({
		mutationFn: (id: string) => deleteTrackCoverApi(id),
		onSuccess: (track) => storeTrack(track, { files: true }),
	});

	return {
		createTrack,
		updateTrack,
		deleteTrack,
		deleteAudio,
		uploadCover,
		deleteCover,
	};
}

/**
 * Счётчик прослушиваний. Списки не перечитываются сразу — только помечаются
 * устаревшими: перерисовка таблицы посреди песни ни к чему.
 */
export function useMarkPlayed() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => markPlayedApi(id),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: musicKeys.lists(),
				refetchType: "none",
			}),
	});
}

export function usePlaylistMutations() {
	const queryClient = useQueryClient();
	// состав плейлиста виден и в карточках треков (playlist_ids)
	const storePlaylist = (p: PlaylistDetail) => {
		queryClient.setQueryData(musicKeys.playlist(p.id), p);
		queryClient.invalidateQueries({
			queryKey: musicKeys.playlists(),
			exact: true,
		});
		queryClient.invalidateQueries({ queryKey: musicKeys.lists() });
		queryClient.invalidateQueries({
			queryKey: [...musicKeys.all, "detail"],
		});
	};

	const createPlaylist = useMutation({
		mutationFn: (dto: PlaylistDTO) => createPlaylistApi(dto),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: musicKeys.playlists() }),
	});
	const updatePlaylist = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: PlaylistDTO }) =>
			updatePlaylistApi(id, dto),
		onSuccess: storePlaylist,
	});
	const deletePlaylist = useMutation({
		mutationFn: (id: string) => deletePlaylistApi(id),
		onSuccess: (_data, id) => {
			queryClient.removeQueries({ queryKey: musicKeys.playlist(id) });
			queryClient.invalidateQueries({ queryKey: musicKeys.all });
		},
	});
	const addTracks = useMutation({
		mutationFn: ({
			id,
			trackIds,
			position,
		}: {
			id: string;
			trackIds: string[];
			position?: number;
		}) => addToPlaylistApi(id, trackIds, position),
		onSuccess: storePlaylist,
	});
	const reorder = useMutation({
		mutationFn: ({ id, trackIds }: { id: string; trackIds: string[] }) =>
			reorderPlaylistApi(id, trackIds),
		// порядок уже показан оптимистично; ответ его подтверждает
		onMutate: ({ id, trackIds }) => {
			const prev = queryClient.getQueryData<PlaylistDetail>(
				musicKeys.playlist(id),
			);
			if (prev) {
				const byId = new Map(prev.items.map((t) => [t.id, t]));
				const items = trackIds.flatMap((tid) => byId.get(tid) ?? []);
				queryClient.setQueryData(musicKeys.playlist(id), { ...prev, items });
			}
			return { prev };
		},
		onError: (_err, { id }, ctx) => {
			if (ctx?.prev) queryClient.setQueryData(musicKeys.playlist(id), ctx.prev);
			queryClient.invalidateQueries({ queryKey: musicKeys.playlist(id) });
		},
		onSuccess: storePlaylist,
	});
	const removeTrack = useMutation({
		mutationFn: ({ id, trackId }: { id: string; trackId: string }) =>
			removeFromPlaylistApi(id, trackId),
		onSuccess: storePlaylist,
	});

	return {
		createPlaylist,
		updatePlaylist,
		deletePlaylist,
		addTracks,
		reorder,
		removeTrack,
	};
}
