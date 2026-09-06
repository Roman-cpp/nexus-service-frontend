import { useQuery } from "@tanstack/react-query";
import { getRoomApi } from "../api/get-room-api";

export const roomKeys = {
	all: ["voice-rooms"] as const,
	detail: (id: string) => [...roomKeys.all, id] as const,
};

/**
 * Публичная информация о комнате. Отдельный хук (не через
 * axiosClientVoiceRooms) — на лобби заходит и гость без аккаунта.
 */
export const useRoomQuery = (roomId: string) => {
	const room = useQuery({
		queryKey: roomKeys.detail(roomId),
		queryFn: () => getRoomApi(roomId),
		// закрытую/удаленную комнату не имеет смысла перезапрашивать
		retry: false,
	});

	return {
		room: room.data ?? null,
		isLoading: room.isLoading,
		isError: room.isError,
		refetch: room.refetch,
	};
};
