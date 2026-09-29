import type { UserRole } from "@/core/auth";

/**
 * Пользователь глазами админки. Шире, чем User из core/auth: там — только
 * то, что нужно самому вошедшему, здесь — служебные поля для списка.
 */
export interface AdminUser {
	id: string;
	email: string;
	firstName: string;
	lastName: string;
	patronymic: string | null;
	twoFactorEnabled: boolean;
	role: UserRole;
	emailVerified: boolean;
	/** Пароль выдан модератором и ещё не сменён владельцем. */
	mustChangePassword: boolean;
	/** id модератора, заведшего аккаунт; null — зарегистрировался сам. */
	createdBy: string | null;
	/** ISO-строка. */
	createdAt: string;
	/** ISO-строка; null — аккаунт не удалён. */
	deletedAt: string | null;
	/** ISO-строка: до этого момента удалённый аккаунт можно вернуть. */
	restoreAvailableUntil: string | null;
}

/** Какой список показывает админка: живые аккаунты или удалённые. */
export type AdminUserStatus = "active" | "deleted";

export interface AdminUserList {
	users: AdminUser[];
	total: number;
}

/**
 * Итог заведения аккаунта. Временный пароль приходит только в этом ответе —
 * повторно его не получить, в базе лежит лишь хеш.
 */
export interface CreatedAdminUser {
	user: AdminUser;
	temporaryPassword: string;
}
