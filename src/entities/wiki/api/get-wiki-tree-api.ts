import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { WikiNode } from "../model/wiki.type";
import { toWikiNode } from "./lib/mappers";
import type { WikiNodePayload } from "./type/type";

/** Все страницы плоским списком, порядок не определён — дерево строит клиент. */
export async function getWikiTreeApi(wikiId: string): Promise<WikiNode[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<WikiNodePayload[]>
	>(`/wikis/${wikiId}/tree`);
	return result.data.data.map(toWikiNode);
}
