import { axiosClientCentralManager } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Clipboard } from "../model/clipboard.type";
import type { ClipboardPayload } from "./type/type";

export async function getClipboardApi(id: string): Promise<HttpSuccessResponse<Clipboard>> {
  const result = await axiosClientCentralManager.get<
    HttpSuccessResponse<ClipboardPayload>
  >(`/clipboards/${id}`);

  const p = result.data.data;

  return {
    data: {
      id: p.id,
      text: p.text,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    },
  };
}
