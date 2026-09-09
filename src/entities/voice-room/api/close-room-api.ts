import { axiosClientVoiceRooms } from "@/core/http-client";

export async function closeRoomApi(roomId: string): Promise<void> {
	await axiosClientVoiceRooms.delete(`/rooms/${encodeURIComponent(roomId)}`);
}
