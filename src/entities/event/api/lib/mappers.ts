import type { CreateEventDTO, UpdateEventDTO } from "../../model/event.dto";
import type {
	EventDetails,
	EventFile,
	EventItem,
} from "../../model/event.type";
import type {
	EventDetailsPayload,
	EventFilePayload,
	EventPayload,
} from "../type/type";

export function toEventItem(p: EventPayload): EventItem {
	return {
		id: p.id,
		title: p.title,
		startsOn: p.starts_on,
		endsOn: p.ends_on,
		startTime: p.start_time,
		endTime: p.end_time,
		timeZone: p.time_zone,
		place: p.place,
		placeUrl: p.place_url,
		status: p.status,
		reminders: p.reminders ?? [],
		catalogId: p.catalog_id,
		filesCount: p.files_count,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

export function toEventFile(p: EventFilePayload): EventFile {
	return {
		id: p.id,
		fileName: p.file_name,
		size: p.size,
		contentType: p.content_type,
		token: p.token,
		createdAt: p.created_at,
	};
}

export function toEventDetails(p: EventDetailsPayload): EventDetails {
	return {
		...toEventItem(p),
		note: p.note ?? "",
		files: p.files.map(toEventFile),
	};
}

/**
 * Тело запроса: только переданные поля. undefined в JSON не попадает, а null
 * у времени уходит как null — сервер понимает это как «на весь день».
 */
export function toEventBody(dto: CreateEventDTO | UpdateEventDTO) {
	return {
		title: dto.title,
		starts_on: dto.startsOn,
		ends_on: dto.endsOn,
		start_time: dto.startTime,
		end_time: dto.endTime,
		time_zone: dto.timeZone,
		place: dto.place,
		place_url: dto.placeUrl,
		note: dto.note,
		status: dto.status,
		reminders: dto.reminders,
	};
}
