import type { EventStatus } from "../../model/event.type";

export interface EventFilePayload {
	id: string;
	file_name: string;
	size: number;
	content_type: string;
	token: string;
	created_at: string;
}

export interface EventPayload {
	id: string;
	title: string;
	starts_on: string;
	ends_on: string;
	start_time: string | null;
	end_time: string | null;
	time_zone: string;
	place: string;
	place_url: string;
	/** Есть только у одного мероприятия, в списках сервер его не отдаёт. */
	note?: string;
	status: EventStatus;
	reminders: number[];
	catalog_id: string | null;
	files_count: number;
	created_at: string;
	updated_at: string;
}

export interface EventDetailsPayload extends EventPayload {
	files: EventFilePayload[];
}

export interface EventListPayload {
	data: EventPayload[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		total_pages: number;
	};
}
