/** Телефон, почта или адрес с меткой («мобильный», «рабочий», своя). */
export interface Channel {
	label: string;
	value: string;
}

export type MessengerType =
	| "telegram"
	| "whatsapp"
	| "viber"
	| "signal"
	| "vk"
	| "instagram"
	| "other";

export interface Messenger {
	type: MessengerType;
	value: string;
}
