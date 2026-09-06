import { axiosClientVoiceRooms } from "@/core/http-client";
import type { CreateRoomPayload, VoiceRoom } from "../model/voice-room.type";

export async function createRoomApi(
	payload: CreateRoomPayload,
): Promise<VoiceRoom> {
	const result = await axiosClientVoiceRooms.post<VoiceRoom>("/rooms", payload);
	return result.data;
}
