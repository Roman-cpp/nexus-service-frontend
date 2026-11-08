import { isAxiosError } from "axios";
import { isAudioFile, TRACK_AUDIO_MAX_BYTES } from "@/entities/music";
import type { HttpErrorResponse } from "@/shared/model";

/** Ошибка до отправки — с текстом для пользователя. */
export class AudioFileError extends Error {}

/** Проверки, которые не стоит гонять до сервера. Формат сервер проверит сам. */
export function checkAudioFile(file: File): void {
	if (!isAudioFile(file)) {
		throw new AudioFileError("Нужен аудиофайл");
	}
	if (file.size > TRACK_AUDIO_MAX_BYTES) {
		throw new AudioFileError(
			`Файл больше ${TRACK_AUDIO_MAX_BYTES / 1024 / 1024} МБ`,
		);
	}
}

/** Текст ошибки загрузки аудио для тоста. */
export function uploadErrorMessage(err: unknown): string {
	if (err instanceof AudioFileError) return err.message;
	if (isAxiosError<HttpErrorResponse>(err)) {
		const body = err.response?.data?.error;
		const field = body?.violations?.find((v) => v.field === "file");
		if (field) return field.message;
		if (body?.code === "QUOTA_EXCEEDED" || body?.code === "PAYLOAD_TOO_LARGE") {
			return body.message;
		}
		if (err.response?.status === 413) return "Файл слишком большой";
	}
	return "Не удалось загрузить аудиофайл";
}
