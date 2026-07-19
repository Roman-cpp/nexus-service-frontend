import type { Bookmark } from "../../model/bookmark.type";
import type { BookmarkPayload } from "../type/type";

export function mapBookmark(p: BookmarkPayload): Bookmark {
	return {
		id: p.id,
		url: p.url,
		title: p.title,
		description: p.description,
		groupId: p.group_id ?? null,
		tags: p.tags.map((t) => ({
			id: t.id,
			name: t.name,
			createdAt: t.created_at,
		})),
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}
