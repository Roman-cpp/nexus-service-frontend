import axios from "axios";
import { envConfig } from "@/shared/config";
import type { VoiceRoom } from "../model/voice-room.type";

/**
 * Публичная информация о комнате — единственный запрос в обход
 * axiosClientVoiceRooms (по аналогии с getPublicNoteApi): у того на 401 висит
 * single-flight refresh со сбросом сессии, а этот эндпоинт открыт всем и
 * куки не смотрит — залогиненный владелец, открывший свою же ссылку, не
 * должен рисковать сессией из-за чужого промаха на этом пути.
 */
export async function getRoomApi(roomId: string): Promise<VoiceRoom> {
	const result = await axios.get<VoiceRoom>(
		`${envConfig.service.voiceRooms}/rooms/${encodeURIComponent(roomId)}`,
	);
	return result.data;
}
