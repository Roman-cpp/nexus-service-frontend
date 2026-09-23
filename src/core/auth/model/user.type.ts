export interface User {
	id: string;
	email: string;
	firstName: string;
	lastName: string;
	patronymic?: string | null;
	/** Включено ли подтверждение входа кодом из письма. */
	twoFactorEnabled: boolean;
}
