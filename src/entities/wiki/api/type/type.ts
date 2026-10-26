export interface WikiNodePayload {
	id: string;
	parent_id: string | null;
	title: string;
	position: number;
	updated_at: string;
}

export interface WikiPayload {
	id: string;
	name: string;
	description: string;
	pages_count: number;
	created_at: string;
	updated_at: string;
}

export interface WikiImportPayload {
	wikis: WikiPayload[];
	pages_count: number;
	skipped: { path: string; reason: string }[] | null;
	skipped_count: number;
	renamed_count: number;
	attachments_count: number;
}

export interface WikiAttachmentPayload {
	id: string;
	wiki_id: string;
	name: string;
	content_type: string;
	size: number;
	created_at: string;
	updated_at: string;
}

export interface WikiPagePayload extends WikiNodePayload {
	wiki_id: string;
	content: string;
	version: number;
	created_at: string;
}
