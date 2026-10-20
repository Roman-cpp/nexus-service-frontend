import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { WikiPage } from "../model/wiki.type";
import { toWikiPage } from "./lib/mappers";
import type { WikiPagePayload } from "./type/type";

export async function getWikiPageApi(
	wikiId: string,
	id: string,
): Promise<WikiPage> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<WikiPagePayload>
	>(`/wikis/${wikiId}/pages/${id}`);
	return toWikiPage(result.data.data);
}
