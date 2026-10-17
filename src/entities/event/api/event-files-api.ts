import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { EventFile } from "../model/event.type";
import { toEventFile } from "./lib/mappers";
import type { EventFilePayload } from "./type/type";

/** Загрузка в папку мероприятия в «Диске» с прикреплением. */
export async function uploadEventFileApi(
	eventId: string,
	file: File,
): Promise<EventFile> {
	const form = new FormData();
	form.append("file", file);

	const result = await axiosClientNexus.post<
		HttpSuccessResponse<EventFilePayload>
	>(`/events/${eventId}/files`, form, {
		headers: { "Content-Type": "multipart/form-data" },
		// как у загрузки в «Диск»: общий таймаут в 15 с рвал бы загрузку с
		// телефона на полпути
		timeout: 0,
	});
	return toEventFile(result.data.data);
}

/** Прикрепить файл, уже лежащий в «Диске». Повтор ничего не меняет. */
export async function attachEventFileApi(
	eventId: string,
	fileId: string,
): Promise<EventFile> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<EventFilePayload>
	>(`/events/${eventId}/files/${fileId}`);
	return toEventFile(result.data.data);
}

/** Открепить: в «Диске» файл остаётся. */
export async function detachEventFileApi(
	eventId: string,
	fileId: string,
): Promise<void> {
	await axiosClientNexus.delete(`/events/${eventId}/files/${fileId}`);
}
