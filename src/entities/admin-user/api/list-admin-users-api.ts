import { axiosClientAuth } from "@/core/auth";
import type { HttpSuccessResponse } from "@/shared/model";
import type { ListAdminUsersParams } from "../model/admin-user.dto";
import type { AdminUserList } from "../model/admin-user.type";
import { mapAdminUser } from "./lib/mappers";
import type { AdminUserListPayload } from "./type/type";

/** Только для модератора — остальным auth-service отвечает 403. */
export async function listAdminUsersApi(
	params?: ListAdminUsersParams,
): Promise<HttpSuccessResponse<AdminUserList>> {
	const result = await axiosClientAuth.get<
		HttpSuccessResponse<AdminUserListPayload>
	>("/admin/users", {
		params: {
			q: params?.query,
			status: params?.status,
			limit: params?.limit,
			offset: params?.offset,
		},
	});

	const payload = result.data.data;
	return {
		data: { users: payload.users.map(mapAdminUser), total: payload.total },
	};
}
