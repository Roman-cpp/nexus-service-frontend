import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { CreateWikiDTO, UpdateWikiDTO } from "../model/wiki.dto";
import type { Wiki } from "../model/wiki.type";
import { toWiki } from "./lib/mappers";
import type { WikiPayload } from "./type/type";

/** Вики пользователя по названию, со счётчиком страниц. */
export async function listWikisApi(): Promise<Wiki[]> {
	const result =
		await axiosClientNexus.get<HttpSuccessResponse<WikiPayload[]>>("/wikis");
	return result.data.data.map(toWiki);
}

export async function getWikiApi(id: string): Promise<Wiki> {
	const result = await axiosClientNexus.get<HttpSuccessResponse<WikiPayload>>(
		`/wikis/${id}`,
	);
	return toWiki(result.data.data);
}

export async function createWikiApi(dto: CreateWikiDTO): Promise<Wiki> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<WikiPayload>>(
		"/wikis",
		dto,
	);
	return toWiki(result.data.data);
}

export async function updateWikiApi(
	id: string,
	dto: UpdateWikiDTO,
): Promise<Wiki> {
	const result = await axiosClientNexus.patch<HttpSuccessResponse<WikiPayload>>(
		`/wikis/${id}`,
		dto,
	);
	return toWiki(result.data.data);
}

/** Вместе со всеми страницами. */
export async function deleteWikiApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/wikis/${id}`);
}
