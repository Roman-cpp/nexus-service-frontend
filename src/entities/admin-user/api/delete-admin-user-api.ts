import { axiosClientAuth } from "@/core/auth";
import type { HttpSuccessResponse } from "@/shared/model";
import type { AdminUser } from "../model/admin-user.type";
import { mapAdminUser } from "./lib/mappers";
import type { AdminUserPayload } from "./type/type";

/**
 * Первый шаг удаления: аккаунт помечен удалённым, сессии погашены. До
 * restoreAvailableUntil его можно вернуть или удалить навсегда. Свой
 * аккаунт и аккаунты модераторов бэкенд не даёт — 403 protected_account.
 */
export async function deleteAdminUserApi(
	id: string,
): Promise<HttpSuccessResponse<AdminUser>> {
	const result = await axiosClientAuth.delete<
		HttpSuccessResponse<{ user: AdminUserPayload }>
	>(`/admin/users/${encodeURIComponent(id)}`);
	return { data: mapAdminUser(result.data.data.user) };
}

export async function restoreAdminUserApi(
	id: string,
): Promise<HttpSuccessResponse<AdminUser>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<{ user: AdminUserPayload }>
	>(`/admin/users/${encodeURIComponent(id)}/restore`);
	return { data: mapAdminUser(result.data.data.user) };
}

/** Второй шаг, необратимый. Живой аккаунт так не удалить — 409 account_not_deleted. */
export async function purgeAdminUserApi(id: string): Promise<void> {
	await axiosClientAuth.delete(
		`/admin/users/${encodeURIComponent(id)}/permanent`,
	);
}
