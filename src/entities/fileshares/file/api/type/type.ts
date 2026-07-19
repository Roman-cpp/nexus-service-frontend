export interface FileSharePayload {
	id: string;
	file_name: string;
	size: number;
	content_type: string;
	token: string;
	catalog_id?: string | null;
	expires_at: string | null;
	max_downloads: number | null;
	downloads: number;
	created_at: string;
}

export interface FileShareListItemPayload {
	id: string;
	file_name: string;
	size: number;
	content_type: string;
	token: string;
	catalog_id?: string | null;
	downloads: number;
	created_at: string;
}

export interface FileShareListPayload {
	data: FileShareListItemPayload[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		total_pages: number;
	};
}
