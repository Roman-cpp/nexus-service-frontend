import axios from "axios";
import { envConfig } from "@/shared/config";
import type { HttpSuccessResponse } from "@/shared/model";
import type { PublicNote } from "../model/note.type";
import { toPublicNote } from "./lib/mappers";
import type { PublicNotePayload } from "./type/type";

/**
 * Заметка по публичной ссылке — единственный запрос в обход axiosClientNexus.
 *
 * У того на 401 висит single-flight refresh со сбросом сессии: залогиненный
 * пользователь, открывший чужую отозванную ссылку, разлогинивался бы из-за
 * чужого промаха. Куки не шлём (нет withCredentials) — эндпоинт их не смотрит,
 * и запрос заведомо анонимный, как у получателя без аккаунта.
 */
export async function getPublicNoteApi(token: string): Promise<PublicNote> {
	const result = await axios.get<HttpSuccessResponse<PublicNotePayload>>(
		`${envConfig.service.nexus}/public/notes/${encodeURIComponent(token)}`,
	);

	return toPublicNote(result.data.data);
}
