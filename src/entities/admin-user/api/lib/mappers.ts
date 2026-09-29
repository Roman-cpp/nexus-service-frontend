import type { AdminUser } from "../../model/admin-user.type";
import type { AdminUserPayload } from "../type/type";

export function mapAdminUser(payload: AdminUserPayload): AdminUser {
	return {
		id: payload.id,
		email: payload.email,
		firstName: payload.first_name,
		lastName: payload.last_name,
		patronymic: payload.patronymic,
		twoFactorEnabled: payload.two_factor_enabled,
		role: payload.role,
		emailVerified: payload.email_verified,
		mustChangePassword: payload.must_change_password,
		createdBy: payload.created_by,
		createdAt: payload.created_at,
		deletedAt: payload.deleted_at ?? null,
		restoreAvailableUntil: payload.restore_available_until ?? null,
	};
}
