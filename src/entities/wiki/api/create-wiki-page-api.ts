import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { CreateWikiPageDTO } from "../model/wiki.dto";
import type { WikiPage } from "../model/wiki.type";
import { toWikiPage } from "./lib/mappers";
import type { WikiPagePayload } from "./type/type";

export async function createWikiPageApi(
	wikiId: string,
	dto: CreateWikiPageDTO,
): Promise<WikiPage> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<WikiPagePayload>
	>(`/wikis/${wikiId}/pages`, {
		parent_id: dto.parentId,
		title: dto.title,
		content: dto.content ?? "",
	});
	return toWikiPage(result.data.data);
}
