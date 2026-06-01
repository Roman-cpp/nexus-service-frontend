import { axiosClientNexus } from "@/core/http-client";

export async function deleteFileshareApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/files/${id}`);
}
