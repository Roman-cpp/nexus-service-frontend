import { axiosClientNexus } from "@/core/http-client";

export async function deleteNoteApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/notes/${id}`);
}
