import { axiosClientCentralManager } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Clipboard, CreateClipboardDTO } from "../model/clipboard.type";
import type { ClipboardPayload } from "./type/type";

export async function createClipboardApi(
  message: CreateClipboardDTO,
): Promise<HttpSuccessResponse<Clipboard>> {
  const result = await axiosClientCentralManager.post<
    HttpSuccessResponse<ClipboardPayload>
  >("/clipboards/", message);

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
