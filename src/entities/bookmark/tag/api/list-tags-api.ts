import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Tag } from "../model/tag.type";
import type { TagPayload } from "./type/type";

export async function listTagsApi(): Promise<HttpSuccessResponse<Tag[]>> {
	const result =
		await axiosClientNexus.get<HttpSuccessResponse<TagPayload[]>>(
			"/bookmarks/tags",
		);

	return {
		data: result.data.data.map((p) => ({
			id: p.id,
			name: p.name,
			createdAt: p.created_at,
		})),
	};
}
