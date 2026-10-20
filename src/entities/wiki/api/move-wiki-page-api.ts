import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { MoveWikiPageDTO } from "../model/wiki.dto";
import type { WikiPage } from "../model/wiki.type";
import { toWikiPage } from "./lib/mappers";
import type { WikiPagePayload } from "./type/type";

export async function moveWikiPageApi(
	wikiId: string,
	id: string,
	dto: MoveWikiPageDTO,
): Promise<WikiPage> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<WikiPagePayload>
	>(`/wikis/${wikiId}/pages/${id}/move`, {
		parent_id: dto.parentId,
		position: dto.position,
	});
	return toWikiPage(result.data.data);
}
