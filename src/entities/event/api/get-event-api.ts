import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { EventDetails } from "../model/event.type";
import { toEventDetails } from "./lib/mappers";
import type { EventDetailsPayload } from "./type/type";

export async function getEventApi(id: string): Promise<EventDetails> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<EventDetailsPayload>
	>(`/events/${id}`);
	return toEventDetails(result.data.data);
}
