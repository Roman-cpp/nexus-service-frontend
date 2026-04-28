import { axiosClientCentralManager } from "@/core/http-client";

export async function deleteClipboardApi(id: string): Promise<void> {
  await axiosClientCentralManager.delete(`/clipboards/${id}`);
}
