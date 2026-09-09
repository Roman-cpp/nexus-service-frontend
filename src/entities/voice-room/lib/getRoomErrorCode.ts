import { isAxiosError } from "axios";

/** Код ошибки voice-rooms-service: {"code": "ROOM_FULL", "message": "..."}. */
export function getRoomErrorCode(error: unknown): string | null {
	if (isAxiosError<{ code?: string }>(error)) {
		return error.response?.data?.code ?? null;
	}
	return null;
}
