import { axiosClientAuth } from "@/core/auth";
import type { HttpSuccessResponse } from "@/shared/model";
import type { CreateAdminUserDTO } from "../model/admin-user.dto";
import type { CreatedAdminUser } from "../model/admin-user.type";
import { mapAdminUser } from "./lib/mappers";
import type { CreatedAdminUserPayload } from "./type/type";

/**
 * Заводит аккаунт с подтверждённой почтой и временным паролем. Пароль
 * генерирует сервер и отдаёт только здесь; при первом входе владелец
 * обязан сменить его на свой.
 */
export async function createAdminUserApi(
	input: CreateAdminUserDTO,
): Promise<HttpSuccessResponse<CreatedAdminUser>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<CreatedAdminUserPayload>
	>("/admin/users", {
		email: input.email,
		last_name: input.lastName,
		first_name: input.firstName,
		patronymic: input.patronymic,
		role: input.role,
	});

	const payload = result.data.data;
	return {
		data: {
			user: mapAdminUser(payload.user),
			temporaryPassword: payload.temporary_password,
		},
	};
}
