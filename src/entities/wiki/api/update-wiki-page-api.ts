import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { UpdateWikiPageDTO } from "../model/wiki.dto";
import type { WikiPage } from "../model/wiki.type";
import { toWikiPage } from "./lib/mappers";
import type { WikiPagePayload } from "./type/type";

/** PATCH: уходят только переданные поля, version — всегда. */
export async function updateWikiPageApi(
	wikiId: string,
	id: string,
	dto: UpdateWikiPageDTO,
): Promise<WikiPage> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<WikiPagePayload>
	>(`/wikis/${wikiId}/pages/${id}`, dto);
	return toWikiPage(result.data.data);
}
