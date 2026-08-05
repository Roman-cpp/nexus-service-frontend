export interface NotePayload {
	id: string;
	title: string;
	content: string;
	created_at: string;
	updated_at: string;
}

export interface NoteListPayload {
	data: NotePayload[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		total_pages: number;
	};
}
