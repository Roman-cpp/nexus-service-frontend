import { axiosClientNexus } from "@/core/http-client";

export async function deleteGroupApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/bookmarks/groups/${id}`);
}
