import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { ShelfDTO } from "../model/library.dto";
import type { Shelf } from "../model/library.type";
import { toShelf } from "./lib/mappers";
import type { ShelfPayload } from "./type/type";

export async function listShelvesApi(): Promise<Shelf[]> {
	const result =
		await axiosClientNexus.get<HttpSuccessResponse<ShelfPayload[]>>(
			"/library/shelves",
		);
	return result.data.data.map(toShelf);
}

export async function createShelfApi(dto: ShelfDTO): Promise<Shelf> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<ShelfPayload>>(
		"/library/shelves",
		dto,
	);
	return toShelf(result.data.data);
}

export async function updateShelfApi(
	id: string,
	dto: ShelfDTO,
): Promise<Shelf> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<ShelfPayload>
	>(`/library/shelves/${id}`, dto);
	return toShelf(result.data.data);
}

export async function deleteShelfApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/library/shelves/${id}`);
}
