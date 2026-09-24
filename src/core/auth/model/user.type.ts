/**
 * Уровень доступа. Модератор ведёт админку: видит всех пользователей
 * и заводит новые аккаунты.
 */
export type UserRole = "user" | "moderator";

export interface User {
	id: string;
	email: string;
	firstName: string;
	lastName: string;
	patronymic?: string | null;
	/** Включено ли подтверждение входа кодом из письма. */
	twoFactorEnabled: boolean;
	role: UserRole;
}
