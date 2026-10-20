import { axiosClientNexus } from "@/core/http-client";
import { parseContentDispositionFileName } from "@/shared/lib";
import type { HttpSuccessResponse } from "@/shared/model";
import type {
	BirthdayOccurrence,
	Contact,
	ContactFields,
	ContactImportStats,
	ContactPage,
	ContactTag,
} from "../model/contact.type";
import type { ContactPayload } from "./type/type";

function toContact(p: ContactPayload): Contact {
	return {
		id: p.id,
		firstName: p.first_name,
		lastName: p.last_name,
		companyId: p.company_id,
		company: p.company,
		position: p.position,
		phones: p.phones ?? [],
		emails: p.emails ?? [],
		messengers: p.messengers ?? [],
		addresses: p.addresses ?? [],
		tags: p.tags ?? [],
		note: p.note,
		favorite: p.favorite,
		birthday: p.birthday,
		birthdayRemindDays: p.birthday_remind_days,
		timeZone: p.time_zone,
		photoVersion: p.photo_version,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

function toBody(f: ContactFields) {
	return {
		first_name: f.firstName,
		last_name: f.lastName,
		// выбранная из справочника — по id; вписанная текстом — по названию:
		// сервер найдет ее без учета регистра или заведет
		company_id: f.companyId,
		company: f.companyId ? "" : f.company,
		position: f.position,
		phones: f.phones,
		emails: f.emails,
		messengers: f.messengers,
		addresses: f.addresses,
		tags: f.tags,
		note: f.note,
		favorite: f.favorite,
		birthday: f.birthday,
		birthday_remind_days: f.birthdayRemindDays,
		time_zone: f.timeZone,
	};
}

export interface ListContactsParams {
	q?: string;
	tag?: string;
	favorite?: boolean;
	page?: number;
	limit?: number;
}

export async function listContactsApi(
	params: ListContactsParams,
): Promise<ContactPage> {
	const result = await axiosClientNexus.get<{
		data: ContactPayload[];
		pagination: {
			total: number;
			page: number;
			limit: number;
			total_pages: number;
		};
	}>("/contacts", {
		params: {
			q: params.q || undefined,
			tag: params.tag || undefined,
			favorite: params.favorite ? true : undefined,
			page: params.page,
			limit: params.limit,
		},
	});
	const { data, pagination } = result.data;
	return {
		data: data.map(toContact),
		pagination: {
			total: pagination.total,
			page: pagination.page,
			limit: pagination.limit,
			totalPages: pagination.total_pages,
		},
	};
}

export async function getContactApi(id: string): Promise<Contact> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<ContactPayload>
	>(`/contacts/${id}`);
	return toContact(result.data.data);
}

export async function createContactApi(
	fields: ContactFields,
): Promise<Contact> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<ContactPayload>
	>("/contacts", toBody(fields));
	return toContact(result.data.data);
}

/** PUT: поля формы заменяются целиком; фото не трогается. */
export async function replaceContactApi(
	id: string,
	fields: ContactFields,
): Promise<Contact> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<ContactPayload>
	>(`/contacts/${id}`, toBody(fields));
	return toContact(result.data.data);
}

export async function deleteContactApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/contacts/${id}`);
}

/** Тело — готовая картинка (JPEG), без multipart. */
export async function setContactPhotoApi(
	id: string,
	photo: Blob,
): Promise<Contact> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<ContactPayload>
	>(`/contacts/${id}/photo`, photo, {
		headers: { "Content-Type": photo.type || "image/jpeg" },
		timeout: 0,
	});
	return toContact(result.data.data);
}

export async function deleteContactPhotoApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/contacts/${id}/photo`);
}

export async function listContactTagsApi(): Promise<ContactTag[]> {
	const result =
		await axiosClientNexus.get<HttpSuccessResponse<ContactTag[]>>(
			"/contacts/tags",
		);
	return result.data.data;
}

export async function listBirthdaysApi(
	from: string,
	to: string,
): Promise<BirthdayOccurrence[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<
			{
				contact_id: string;
				name: string;
				date: string;
				turns: number | null;
				photo_version: number;
			}[]
		>
	>("/contacts/birthdays", { params: { from, to } });
	return result.data.data.map((o) => ({
		contactId: o.contact_id,
		name: o.name,
		date: o.date,
		turns: o.turns,
		photoVersion: o.photo_version,
	}));
}

/**
 * Вся книга файлом vCard, с фото внутри. Файл сразу сохраняется: имя —
 * из ответа сервера, `contacts-ГГГГ-ММ-ДД.vcf`.
 */
export async function exportContactsApi(): Promise<void> {
	const result = await axiosClientNexus.get<Blob>("/contacts/export", {
		responseType: "blob",
		// книга с фото — мегабайты: общий таймаут клиента для неё мал
		timeout: 0,
	});
	const disposition = result.headers["content-disposition"] as
		| string
		| undefined;

	const url = URL.createObjectURL(result.data);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download =
		parseContentDispositionFileName(disposition) ?? "contacts.vcf";
	anchor.click();
	URL.revokeObjectURL(url);
}

/**
 * Заменить книгу файлом vCard: после загрузки контактов ровно столько и
 * ровно таких, как в файле. Тело — сам файл, без multipart. `timeZone` —
 * пояс напоминаний для карточек из чужих программ: в них его нет.
 */
export async function importContactsApi(
	file: File,
	timeZone: string,
): Promise<ContactImportStats> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<ContactImportStats>
	>("/contacts/import", file, {
		params: { time_zone: timeZone },
		headers: { "Content-Type": "text/vcard" },
		timeout: 0,
	});
	return result.data.data;
}
