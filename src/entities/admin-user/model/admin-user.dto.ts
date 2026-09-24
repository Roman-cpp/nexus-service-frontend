import type { UserRole } from "@/core/auth";

export interface CreateAdminUserDTO {
	email: string;
	lastName: string;
	firstName: string;
	patronymic?: string;
	role: UserRole;
}

export interface ListAdminUsersParams {
	query?: string;
	limit?: number;
	offset?: number;
}
