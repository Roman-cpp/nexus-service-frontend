export interface CreateBookmarkDTO {
	url: string;
	title: string;
	description?: string;
	groupId?: string;
	tags?: string[];
}

export type UpdateBookmarkDTO = CreateBookmarkDTO;
