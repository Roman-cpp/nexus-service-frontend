import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Group } from "../model/group.type";
import type { GroupPayload } from "./type/type";

export async function getGroupApi(
	id: string,
): Promise<HttpSuccessResponse<Group>> {
	const result = await axiosClientNexus.get<HttpSuccessResponse<GroupPayload>>(
		`/bookmarks/groups/${id}`,
	);

	const p = result.data.data;

	return {
		data: {
			id: p.id,
			name: p.name,
			createdAt: p.created_at,
			updatedAt: p.updated_at,
		},
	};
}
