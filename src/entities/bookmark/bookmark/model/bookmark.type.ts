import type { Tag } from "../../tag/model/tag.type";

export interface Bookmark {
	id: string;
	url: string;
	title: string;
	description: string;
	groupId: string | null;
	tags: Tag[];
	createdAt: string;
	updatedAt: string;
}

export interface BookmarkPagination {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

export interface BookmarkList {
	data: Bookmark[];
	pagination: BookmarkPagination;
}
