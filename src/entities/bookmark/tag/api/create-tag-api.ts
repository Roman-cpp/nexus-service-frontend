import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { CreateTagDTO } from "../model/tag.dto";
import type { Tag } from "../model/tag.type";
import type { TagPayload } from "./type/type";

export async function createTagApi(
	input: CreateTagDTO,
): Promise<HttpSuccessResponse<Tag>> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<TagPayload>>(
		"/bookmarks/tags",
		input,
	);

	const p = result.data.data;

	return {
		data: {
			id: p.id,
			name: p.name,
			createdAt: p.created_at,
		},
	};
}
