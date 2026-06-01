export interface ClipboardItem {
	id: string;
	message: string;
	createdAt: string;
	updatedAt: string;
}

export interface CreateClipboardItemDTO {
	text: string;
}
