import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { UpdateBookmarkDTO } from "../model/bookmark.dto";
import type { Bookmark } from "../model/bookmark.type";
import { mapBookmark } from "./lib/mappers";
import type { BookmarkPayload } from "./type/type";

export async function updateBookmarkApi(
	id: string,
	input: UpdateBookmarkDTO,
): Promise<HttpSuccessResponse<Bookmark>> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<BookmarkPayload>
	>(`/bookmarks/${id}`, {
		url: input.url,
		title: input.title,
		description: input.description,
		group_id: input.groupId,
		tags: input.tags,
	});

	return { data: mapBookmark(result.data.data) };
}
