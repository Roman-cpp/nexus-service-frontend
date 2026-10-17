import type {
	ContactChannel,
	ContactMessenger,
} from "../../model/contact.type";

export interface ContactPayload {
	id: string;
	first_name: string;
	last_name: string;
	company_id: string | null;
	company: string;
	position: string;
	phones: ContactChannel[];
	emails: ContactChannel[];
	messengers: ContactMessenger[];
	addresses: ContactChannel[];
	tags: string[];
	note: string;
	favorite: boolean;
	birthday: string | null;
	birthday_remind_days: number | null;
	time_zone: string;
	photo_version: number;
	created_at: string;
	updated_at: string;
}
