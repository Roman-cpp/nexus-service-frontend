import { axiosClientNexus } from "@/core/http-client";
import type { BookmarkList } from "../model/bookmark.type";
import { mapBookmark } from "./lib/mappers";
import type { BookmarkListPayload } from "./type/type";

interface ListParams {
	page?: number;
	limit?: number;
	groupId?: string;
	tag?: string;
}

export async function listBookmarksApi(
	params?: ListParams,
): Promise<BookmarkList> {
	const result = await axiosClientNexus.get<BookmarkListPayload>(
		"/bookmarks",
		{
			params: {
				page: params?.page,
				limit: params?.limit,
				group_id: params?.groupId,
				tag: params?.tag,
			},
		},
	);

	const raw = result.data;

	return {
		data: raw.data.map(mapBookmark),
		pagination: {
			total: raw.pagination.total,
			page: raw.pagination.page,
			limit: raw.pagination.limit,
			totalPages: raw.pagination.total_pages,
		},
	};
}
