import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Bookmark } from "../model/bookmark.type";
import { mapBookmark } from "./lib/mappers";
import type { BookmarkPayload } from "./type/type";

export async function getBookmarkApi(
	id: string,
): Promise<HttpSuccessResponse<Bookmark>> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<BookmarkPayload>
	>(`/bookmarks/${id}`);

	return { data: mapBookmark(result.data.data) };
}
