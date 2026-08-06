import { axiosClientNexus } from "@/core/http-client";

/** Отзывает публичный доступ. Ссылка перестаёт работать безвозвратно. */
export async function unshareNoteApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/notes/${id}/share`);
}
