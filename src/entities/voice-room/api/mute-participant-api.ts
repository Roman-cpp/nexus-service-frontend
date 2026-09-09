import { axiosClientVoiceRooms } from "@/core/http-client";

export async function muteParticipantApi(
	roomId: string,
	identity: string,
): Promise<void> {
	await axiosClientVoiceRooms.post(
		`/rooms/${encodeURIComponent(roomId)}/participants/${encodeURIComponent(identity)}/mute`,
	);
}
