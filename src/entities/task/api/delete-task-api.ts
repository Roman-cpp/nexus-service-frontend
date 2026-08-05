import { axiosClientNexus } from "@/core/http-client";

export async function deleteTaskApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/tasks/${id}`);
}
