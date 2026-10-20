import { envConfig } from "@/shared/config";
import type { Contact, ContactFields } from "../model/contact.type";

type Named = Pick<Contact, "firstName" | "lastName" | "company">;

/** Как контакт подписывается: имя и фамилия, иначе компания. */
export function contactName(c: Named): string {
	const name = `${c.firstName} ${c.lastName}`.trim();
	return name || c.company;
}

/** Две буквы для аватара без фото. */
export function contactInitials(c: Named): string {
	const first = c.firstName.trim()[0] ?? "";
	const last = c.lastName.trim()[0] ?? "";
	const letters = first + last || c.company.trim().slice(0, 2);
	return letters.toUpperCase();
}

/** Цвет аватара — стабильный для имени, как у закладок. */
export function contactColor(seed: string): string {
	let hash = 0;
	for (let i = 0; i < seed.length; i++) {
		hash = seed.charCodeAt(i) + ((hash << 5) - hash);
	}
	return `hsl(${Math.abs(hash) % 360} 45% 45%)`;
}

/**
 * Адрес фото. Версия в адресе: сервер отдаёт фото с вечным кешем, и новое
 * фото должно быть новым адресом, иначе браузер показал бы старое.
 */
export function contactPhotoUrl(id: string, version: number): string | null {
	if (!version) return null;
	return `${envConfig.service.nexus}/contacts/${id}/photo?v=${version}`;
}

/** Первая буква для алфавитного указателя; «#» — для цифр и прочего. */
export function contactLetter(c: Named): string {
	const letter = contactName(c).trim()[0]?.toUpperCase() ?? "#";
	return /\p{L}/u.test(letter) ? letter : "#";
}

/**
 * Поля формы из контакта — для быстрых правок вроде звёздочки «избранное»:
 * PUT заменяет поля целиком, и отправить надо все, а не одно.
 */
export function contactToFields(c: Contact): ContactFields {
	const {
		id: _id,
		photoVersion: _pv,
		createdAt: _c,
		updatedAt: _u,
		...fields
	} = c;
	return fields;
}
