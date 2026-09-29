import type { UserRole } from "@/core/auth";

export interface AdminUserPayload {
	id: string;
	email: string;
	first_name: string;
	last_name: string;
	patronymic: string | null;
	two_factor_enabled: boolean;
	role: UserRole;
	email_verified: boolean;
	must_change_password: boolean;
	created_by: string | null;
	created_at: string;
	deleted_at: string | null;
	restore_available_until: string | null;
}

export interface AdminUserListPayload {
	users: AdminUserPayload[];
	total: number;
}

export interface CreatedAdminUserPayload {
	user: AdminUserPayload;
	temporary_password: string;
}
