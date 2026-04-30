export interface User {
	id: string;
	email: string;
	firstName: string;
	lastName: string;
	patronymic?: string;
	role: Role;
}

export type Role = "admin" | "trader";
