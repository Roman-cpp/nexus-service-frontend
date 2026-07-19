import { axiosClientNexus } from "@/core/http-client";

export async function deleteTagApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/bookmarks/tags/${id}`);
}
