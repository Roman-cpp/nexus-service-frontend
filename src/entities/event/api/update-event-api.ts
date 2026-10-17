import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { UpdateEventDTO } from "../model/event.dto";
import type { EventItem } from "../model/event.type";
import { toEventBody, toEventItem } from "./lib/mappers";
import type { EventPayload } from "./type/type";

/**
 * PATCH: уходят только переданные поля. Ответ — мероприятие без файлов, но
 * с заметкой: сервер отдаёт её на чтение одного мероприятия и на правку.
 */
export async function updateEventApi(
	id: string,
	dto: UpdateEventDTO,
): Promise<EventItem & { note: string }> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<EventPayload>
	>(`/events/${id}`, toEventBody(dto));
	const p = result.data.data;
	return { ...toEventItem(p), note: p.note ?? "" };
}
