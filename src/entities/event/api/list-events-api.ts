import { axiosClientNexus } from "@/core/http-client";
import type { EventPage } from "../model/event.type";
import { toEventItem } from "./lib/mappers";
import type { EventListPayload } from "./type/type";

export interface ListEventsParams {
	/** Мероприятия, закончившиеся не раньше этой даты (YYYY-MM-DD). */
	from?: string;
	/** Мероприятия, начавшиеся не позже этой даты. */
	to?: string;
	order?: "asc" | "desc";
	page?: number;
	limit?: number;
}

export async function listEventsApi(
	params: ListEventsParams,
): Promise<EventPage> {
	const result = await axiosClientNexus.get<EventListPayload>("/events", {
		params,
	});
	const raw = result.data;

	return {
		data: raw.data.map(toEventItem),
		pagination: {
			total: raw.pagination.total,
			page: raw.pagination.page,
			limit: raw.pagination.limit,
			totalPages: raw.pagination.total_pages,
		},
	};
}
