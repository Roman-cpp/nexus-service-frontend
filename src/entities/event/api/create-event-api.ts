import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { CreateEventDTO } from "../model/event.dto";
import type { EventItem } from "../model/event.type";
import { toEventBody, toEventItem } from "./lib/mappers";
import type { EventPayload } from "./type/type";

export async function createEventApi(dto: CreateEventDTO): Promise<EventItem> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<EventPayload>>(
		"/events",
		toEventBody(dto),
	);
	return toEventItem(result.data.data);
}
