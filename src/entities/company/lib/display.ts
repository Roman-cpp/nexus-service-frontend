import { envConfig } from "@/shared/config";
import type {
	Company,
	CompanyFields,
	CompanyRelation,
	InteractionKind,
	Requisites,
} from "../model/company.type";

export const RELATION_LABELS: Record<Exclude<CompanyRelation, "">, string> = {
	client: "Клиент",
	partner: "Партнёр",
	supplier: "Поставщик",
	contractor: "Подрядчик",
	employer: "Работодатель",
	competitor: "Конкурент",
	other: "Другое",
};

export const RELATIONS = Object.keys(RELATION_LABELS) as Exclude<
	CompanyRelation,
	""
>[];

export const INTERACTION_LABELS: Record<InteractionKind, string> = {
	call: "Звонок",
	meeting: "Встреча",
	email: "Письмо",
	message: "Сообщение",
	note: "Заметка",
};

export const INTERACTION_KINDS = Object.keys(
	INTERACTION_LABELS,
) as InteractionKind[];

/** Адрес логотипа с версией: новая картинка — новый адрес (вечный кеш). */
export function companyLogoUrl(id: string, version: number): string | null {
	if (!version) return null;
	return `${envConfig.service.nexus}/companies/${id}/logo?v=${version}`;
}

/** Сайт без схемы и слеша — для подписи: «yandex.ru». */
export function websiteLabel(url: string): string {
	return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/** Поля формы из компании — для быстрых правок целиком (PUT). */
export function companyToFields(c: Company): CompanyFields {
	const {
		id: _id,
		logoVersion: _l,
		employeesCount: _e,
		createdAt: _c,
		updatedAt: _u,
		...fields
	} = c;
	return fields;
}

export const EMPTY_REQUISITES: Requisites = {
	legalName: "",
	inn: "",
	kpp: "",
	ogrn: "",
	legalAddress: "",
	bankName: "",
	bik: "",
	account: "",
	corrAccount: "",
};

const REQUISITE_LABELS: [keyof Requisites, string][] = [
	["legalName", "Наименование"],
	["inn", "ИНН"],
	["kpp", "КПП"],
	["ogrn", "ОГРН"],
	["legalAddress", "Юридический адрес"],
	["bankName", "Банк"],
	["bik", "БИК"],
	["account", "Р/с"],
	["corrAccount", "К/с"],
];

/** Заполненные реквизиты парами «подпись — значение». */
export function requisiteRows(
	r: Requisites,
): { key: keyof Requisites; label: string; value: string }[] {
	return REQUISITE_LABELS.filter(([key]) => r[key]).map(([key, label]) => ({
		key,
		label,
		value: r[key],
	}));
}

/** Реквизиты одним текстом — вставить в счет или письмо бухгалтерии. */
export function requisitesText(r: Requisites): string {
	return requisiteRows(r)
		.map((row) => `${row.label}: ${row.value}`)
		.join("\n");
}
