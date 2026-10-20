import type {
	Channel,
	Messenger,
	MessengerType as SharedMessengerType,
} from "@/shared/model";

/** Каналы связи — общие с компаниями (shared/model). */
export type ContactChannel = Channel;
export type ContactMessenger = Messenger;
export type MessengerType = SharedMessengerType;

export interface Contact {
	id: string;
	firstName: string;
	lastName: string;
	/** Компания из справочника; null — не указана. */
	companyId: string | null;
	/** Название компании — для подписи, приходит с сервера. */
	company: string;
	position: string;
	phones: ContactChannel[];
	emails: ContactChannel[];
	messengers: ContactMessenger[];
	addresses: ContactChannel[];
	tags: string[];
	note: string;
	favorite: boolean;
	/** 'YYYY-MM-DD' или '--MM-DD' (год неизвестен); null — не указан. */
	birthday: string | null;
	/** За сколько дней напомнить о дне рождения; null — не напоминать. */
	birthdayRemindDays: number | null;
	timeZone: string;
	/** 0 — фото нет. */
	photoVersion: number;
	createdAt: string;
	updatedAt: string;
}

/** Поля формы — всё, что пользователь правит; PUT заменяет их целиком. */
export type ContactFields = Omit<
	Contact,
	"id" | "photoVersion" | "createdAt" | "updatedAt"
>;

export interface ContactTag {
	name: string;
	count: number;
}

/** День рождения, попавший в диапазон календаря. */
export interface BirthdayOccurrence {
	contactId: string;
	name: string;
	/** YYYY-MM-DD */
	date: string;
	/** Сколько исполняется; null — год неизвестен. */
	turns: number | null;
	photoVersion: number;
}

export interface ContactPage {
	data: Contact[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		totalPages: number;
	};
}

/** Что сделала загрузка книги из файла. */
export interface ContactImportStats {
	created: number;
	updated: number;
	deleted: number;
}
