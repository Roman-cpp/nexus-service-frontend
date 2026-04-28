import { axiosClientNexus } from "@/core/http-client";

export async function deleteClipboardApi(id: string): Promise<void> {
  await axiosClientNexus.delete(`/clipboards/${id}`);
}
