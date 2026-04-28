import { axiosClientCentralManager } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Clipboard, UpdateClipboardDTO } from "../model/clipboard.type";
import type { ClipboardPayload } from "./type/type";

export async function updateClipboardApi(
  id: string,
  input: UpdateClipboardDTO,
): Promise<HttpSuccessResponse<Clipboard>> {
  const result = await axiosClientCentralManager.put<
    HttpSuccessResponse<ClipboardPayload>
  >(`/clipboards/${id}`, input);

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
