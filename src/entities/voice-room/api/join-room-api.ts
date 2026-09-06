import { axiosClientVoiceRooms } from "@/core/http-client";
import type { JoinResult } from "../model/voice-room.type";

export async function joinRoomApi(
	roomId: string,
	displayName: string,
): Promise<JoinResult> {
	const result = await axiosClientVoiceRooms.post<JoinResult>(
		`/rooms/${encodeURIComponent(roomId)}/join`,
		{ displayName },
	);
	return result.data;
}
