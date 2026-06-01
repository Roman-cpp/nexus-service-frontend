import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { ClipboardItem } from "../model/clipboard.type";
import type { ClipboardPayload } from "./type/type";

export async function getClipboardsApi(): Promise<
	HttpSuccessResponse<ClipboardItem[]>
> {
	const result =
		await axiosClientNexus.get<HttpSuccessResponse<ClipboardPayload[]>>(
			"/clipboards",
		);

	return {
		data: result.data.data.map((p) => ({
			id: p.id,
			message: p.message,
			createdAt: p.created_at,
			updatedAt: p.updated_at,
		})),
	};
}
