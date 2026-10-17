import type { Channel, Messenger } from "@/shared/model";

export type CompanyRelation =
	| ""
	| "client"
	| "partner"
	| "supplier"
	| "contractor"
	| "employer"
	| "competitor"
	| "other";

export interface Requisites {
	legalName: string;
	inn: string;
	kpp: string;
	ogrn: string;
	legalAddress: string;
	bankName: string;
	bik: string;
	account: string;
	corrAccount: string;
}

export interface Company {
	id: string;
	name: string;
	website: string;
	industry: string;
	/** Markdown. */
	description: string;
	phones: Channel[];
	emails: Channel[];
	messengers: Messenger[];
	addresses: Channel[];
	tags: string[];
	relation: CompanyRelation;
	requisites: Requisites;
	/** 0 — логотипа нет. */
	logoVersion: number;
	employeesCount: number;
	createdAt: string;
	updatedAt: string;
}

/** Сотрудник в карточке компании — контакт с ее company_id. */
export interface Employee {
	id: string;
	firstName: string;
	lastName: string;
	position: string;
	phones: Channel[];
	emails: Channel[];
	photoVersion: number;
}

export interface CompanyDetails extends Company {
	employees: Employee[];
}

export type CompanyFields = Omit<
	Company,
	"id" | "logoVersion" | "employeesCount" | "createdAt" | "updatedAt"
>;

export type InteractionKind = "call" | "meeting" | "email" | "message" | "note";

export interface Interaction {
	id: string;
	companyId: string;
	/** YYYY-MM-DD */
	happenedOn: string;
	kind: InteractionKind;
	text: string;
	contactId: string | null;
	contactName: string;
	createdAt: string;
}

export interface InteractionFields {
	happenedOn: string;
	kind: InteractionKind;
	text: string;
	contactId: string | null;
}

export interface CompanyTag {
	name: string;
	count: number;
}

export interface Page<T> {
	data: T[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		totalPages: number;
	};
}
