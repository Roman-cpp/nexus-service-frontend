import type { UserRole } from "@/core/auth";
import type { AdminUserStatus } from "./admin-user.type";

export interface CreateAdminUserDTO {
	email: string;
	lastName: string;
	firstName: string;
	patronymic?: string;
	role: UserRole;
}

export interface ListAdminUsersParams {
	query?: string;
	status?: AdminUserStatus;
	limit?: number;
	offset?: number;
}
