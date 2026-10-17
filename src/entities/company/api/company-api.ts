import { axiosClientNexus } from "@/core/http-client";
import type { Channel, HttpSuccessResponse, Messenger } from "@/shared/model";
import type {
	Company,
	CompanyDetails,
	CompanyFields,
	CompanyRelation,
	CompanyTag,
	Employee,
	Interaction,
	InteractionFields,
	InteractionKind,
	Page,
	Requisites,
} from "../model/company.type";

interface RequisitesPayload {
	legal_name: string;
	inn: string;
	kpp: string;
	ogrn: string;
	legal_address: string;
	bank_name: string;
	bik: string;
	account: string;
	corr_account: string;
}

interface CompanyPayload {
	id: string;
	name: string;
	website: string;
	industry: string;
	description: string;
	phones: Channel[];
	emails: Channel[];
	messengers: Messenger[];
	addresses: Channel[];
	tags: string[];
	relation: CompanyRelation;
	requisites: RequisitesPayload;
	logo_version: number;
	employees_count: number;
	created_at: string;
	updated_at: string;
}

interface EmployeePayload {
	id: string;
	first_name: string;
	last_name: string;
	position: string;
	phones: Channel[];
	emails: Channel[];
	photo_version: number;
}

interface InteractionPayload {
	id: string;
	company_id: string;
	happened_on: string;
	kind: InteractionKind;
	text: string;
	contact_id: string | null;
	contact_name: string;
	created_at: string;
}

interface PagePayload<T> {
	data: T[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		total_pages: number;
	};
}

function toRequisites(r: Partial<RequisitesPayload> | undefined): Requisites {
	return {
		legalName: r?.legal_name ?? "",
		inn: r?.inn ?? "",
		kpp: r?.kpp ?? "",
		ogrn: r?.ogrn ?? "",
		legalAddress: r?.legal_address ?? "",
		bankName: r?.bank_name ?? "",
		bik: r?.bik ?? "",
		account: r?.account ?? "",
		corrAccount: r?.corr_account ?? "",
	};
}

function toCompany(p: CompanyPayload): Company {
	return {
		id: p.id,
		name: p.name,
		website: p.website,
		industry: p.industry,
		description: p.description,
		phones: p.phones ?? [],
		emails: p.emails ?? [],
		messengers: p.messengers ?? [],
		addresses: p.addresses ?? [],
		tags: p.tags ?? [],
		relation: p.relation,
		requisites: toRequisites(p.requisites),
		logoVersion: p.logo_version,
		employeesCount: p.employees_count,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

function toEmployee(p: EmployeePayload): Employee {
	return {
		id: p.id,
		firstName: p.first_name,
		lastName: p.last_name,
		position: p.position,
		phones: p.phones ?? [],
		emails: p.emails ?? [],
		photoVersion: p.photo_version,
	};
}

function toInteraction(p: InteractionPayload): Interaction {
	return {
		id: p.id,
		companyId: p.company_id,
		happenedOn: p.happened_on,
		kind: p.kind,
		text: p.text,
		contactId: p.contact_id,
		contactName: p.contact_name,
		createdAt: p.created_at,
	};
}

function toPage<P, T>(raw: PagePayload<P>, map: (p: P) => T): Page<T> {
	return {
		data: raw.data.map(map),
		pagination: {
			total: raw.pagination.total,
			page: raw.pagination.page,
			limit: raw.pagination.limit,
			totalPages: raw.pagination.total_pages,
		},
	};
}

function toBody(f: CompanyFields) {
	const r = f.requisites;
	return {
		name: f.name,
		website: f.website,
		industry: f.industry,
		description: f.description,
		phones: f.phones,
		emails: f.emails,
		messengers: f.messengers,
		addresses: f.addresses,
		tags: f.tags,
		relation: f.relation,
		requisites: {
			legal_name: r.legalName,
			inn: r.inn,
			kpp: r.kpp,
			ogrn: r.ogrn,
			legal_address: r.legalAddress,
			bank_name: r.bankName,
			bik: r.bik,
			account: r.account,
			corr_account: r.corrAccount,
		},
	};
}

export interface ListCompaniesParams {
	q?: string;
	tag?: string;
	relation?: CompanyRelation;
	page?: number;
	limit?: number;
}

export async function listCompaniesApi(
	params: ListCompaniesParams,
): Promise<Page<Company>> {
	const result = await axiosClientNexus.get<PagePayload<CompanyPayload>>(
		"/companies",
		{
			params: {
				q: params.q || undefined,
				tag: params.tag || undefined,
				relation: params.relation || undefined,
				page: params.page,
				limit: params.limit,
			},
		},
	);
	return toPage(result.data, toCompany);
}

export async function getCompanyApi(id: string): Promise<CompanyDetails> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<CompanyPayload & { employees: EmployeePayload[] }>
	>(`/companies/${id}`);
	const p = result.data.data;
	return { ...toCompany(p), employees: p.employees.map(toEmployee) };
}

export async function createCompanyApi(
	fields: CompanyFields,
): Promise<Company> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<CompanyPayload>
	>("/companies", toBody(fields));
	return toCompany(result.data.data);
}

export async function replaceCompanyApi(
	id: string,
	fields: CompanyFields,
): Promise<Company> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<CompanyPayload>
	>(`/companies/${id}`, toBody(fields));
	return toCompany(result.data.data);
}

export async function deleteCompanyApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/companies/${id}`);
}

export async function setCompanyLogoApi(
	id: string,
	logo: Blob,
): Promise<Company> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<CompanyPayload>
	>(`/companies/${id}/logo`, logo, {
		headers: { "Content-Type": logo.type || "image/jpeg" },
		timeout: 0,
	});
	return toCompany(result.data.data);
}

export async function deleteCompanyLogoApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/companies/${id}/logo`);
}

export async function listCompanyTagsApi(): Promise<CompanyTag[]> {
	const result =
		await axiosClientNexus.get<HttpSuccessResponse<CompanyTag[]>>(
			"/companies/tags",
		);
	return result.data.data;
}

export async function listInteractionsApi(
	companyId: string,
	page: number,
	limit: number,
): Promise<Page<Interaction>> {
	const result = await axiosClientNexus.get<PagePayload<InteractionPayload>>(
		`/companies/${companyId}/interactions`,
		{ params: { page, limit } },
	);
	return toPage(result.data, toInteraction);
}

const interactionBody = (f: InteractionFields) => ({
	happened_on: f.happenedOn,
	kind: f.kind,
	text: f.text,
	contact_id: f.contactId,
});

export async function addInteractionApi(
	companyId: string,
	fields: InteractionFields,
): Promise<Interaction> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<InteractionPayload>
	>(`/companies/${companyId}/interactions`, interactionBody(fields));
	return toInteraction(result.data.data);
}

export async function replaceInteractionApi(
	companyId: string,
	id: string,
	fields: InteractionFields,
): Promise<Interaction> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<InteractionPayload>
	>(`/companies/${companyId}/interactions/${id}`, interactionBody(fields));
	return toInteraction(result.data.data);
}

export async function deleteInteractionApi(
	companyId: string,
	id: string,
): Promise<void> {
	await axiosClientNexus.delete(`/companies/${companyId}/interactions/${id}`);
}
