import { axiosClientNexus } from "@/core/http-client";

export async function deleteBookmarkApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/bookmarks/${id}`);
}
