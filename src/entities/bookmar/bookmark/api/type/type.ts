export interface BookmarkTagPayload {
	id: string;
	name: string;
	created_at: string;
}

export interface BookmarkPayload {
	id: string;
	url: string;
	title: string;
	description: string;
	group_id?: string;
	tags: BookmarkTagPayload[];
	created_at: string;
	updated_at: string;
}

export interface BookmarkListPayload {
	data: BookmarkPayload[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		total_pages: number;
	};
}
