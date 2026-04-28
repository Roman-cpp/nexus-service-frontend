import { axiosClientCentralManager } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Clipboard } from "../model/clipboard.type";
import type { ClipboardPayload } from "./type/type";

export async function listClipboardsApi(): Promise<HttpSuccessResponse<Clipboard[]>> {
  const result = await axiosClientCentralManager.get<
    HttpSuccessResponse<ClipboardPayload[]>
  >("/clipboards/");

  return {
    data: result.data.data.map((p) => ({
      id: p.id,
      text: p.text,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    })),
  };
}
