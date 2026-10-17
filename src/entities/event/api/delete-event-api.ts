import { axiosClientNexus } from "@/core/http-client";

/** deleteFiles — удалить заодно папку мероприятия в «Диске» с содержимым. */
export async function deleteEventApi(
	id: string,
	deleteFiles: boolean,
): Promise<void> {
	await axiosClientNexus.delete(`/events/${id}`, {
		params: deleteFiles ? { delete_files: true } : undefined,
	});
}
