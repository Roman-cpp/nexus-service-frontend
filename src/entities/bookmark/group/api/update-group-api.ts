import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { UpdateGroupDTO } from "../model/group.dto";
import type { Group } from "../model/group.type";
import type { GroupPayload } from "./type/type";

export async function updateGroupApi(
	id: string,
	input: UpdateGroupDTO,
): Promise<HttpSuccessResponse<Group>> {
	const result = await axiosClientNexus.put<HttpSuccessResponse<GroupPayload>>(
		`/bookmarks/groups/${id}`,
		input,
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
