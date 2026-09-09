import axios from "axios";
import { envConfig } from "@/shared/config";
import type { JoinResult } from "../model/voice-room.type";

/** Гостевой вход — анонимный запрос, см. get-room-api.ts. */
export async function guestJoinRoomApi(
	roomId: string,
	displayName: string,
): Promise<JoinResult> {
	const result = await axios.post<JoinResult>(
		`${envConfig.service.voiceRooms}/rooms/${encodeURIComponent(roomId)}/guest-join`,
		{ displayName },
	);
	return result.data;
}
