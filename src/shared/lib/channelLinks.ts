/*
 * Ссылки для каналов связи — общие для контактов и компаний. Строятся
 * только https, tel и viber: схемы из пользовательского ввода (javascript:)
 * не открываются.
 */

import type { Messenger, MessengerType } from "../model";

export const MESSENGER_LABELS: Record<MessengerType, string> = {
	telegram: "Telegram",
	whatsapp: "WhatsApp",
	viber: "Viber",
	signal: "Signal",
	vk: "ВКонтакте",
	instagram: "Instagram",
	other: "Другое",
};

export const MESSENGER_TYPES = Object.keys(MESSENGER_LABELS) as MessengerType[];

function digits(value: string): string {
	return value.replace(/\D/g, "");
}

/** tel: — только «+» и цифры: скобки и пробелы набиратель не любит. */
export function telHref(phone: string): string {
	const plus = phone.trim().startsWith("+") ? "+" : "";
	return `tel:${plus}${digits(phone)}`;
}

/**
 * Ссылка, если пользователь сам вписал адрес. Только http(s): javascript:
 * и прочие схемы из поля контакта открываться не должны.
 */
function ownUrl(value: string): string | null {
	try {
		const url = new URL(value.trim());
		return url.protocol === "https:" || url.protocol === "http:"
			? url.href
			: null;
	} catch {
		return null;
	}
}

/** Ник без «@» и без адреса профиля вокруг — для сборки своей ссылки. */
function handle(value: string): string {
	return encodeURIComponent(value.trim().replace(/^@/, ""));
}

const looksLikePhone = (value: string) =>
	/^\+?[\d\s()-]{6,}$/.test(value.trim());

/**
 * Ссылка на чат или профиль. null — открыть нечего (только скопировать).
 * Номер или ник — по правилам мессенджера; готовый адрес — как есть.
 */
export function messengerHref({ type, value }: Messenger): string | null {
	const own = ownUrl(value);
	if (own) return own;

	switch (type) {
		case "telegram":
			return looksLikePhone(value)
				? `https://t.me/+${digits(value)}`
				: `https://t.me/${handle(value)}`;
		case "whatsapp":
			return looksLikePhone(value) ? `https://wa.me/${digits(value)}` : null;
		case "viber":
			return looksLikePhone(value)
				? `viber://chat?number=%2B${digits(value)}`
				: null;
		case "signal":
			return looksLikePhone(value)
				? `https://signal.me/#p/+${digits(value)}`
				: null;
		case "vk":
			return `https://vk.com/${handle(value)}`;
		case "instagram":
			return `https://instagram.com/${handle(value)}`;
		default:
			return null;
	}
}

export function mapHref(address: string): string {
	return `https://yandex.ru/maps/?text=${encodeURIComponent(address)}`;
}
