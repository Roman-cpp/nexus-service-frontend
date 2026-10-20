export interface CreateWikiDTO {
	name: string;
	description: string;
}

/** Частичная правка вики: не переданное поле не меняется. */
export interface UpdateWikiDTO {
	name?: string;
	description?: string;
}

export interface CreateWikiPageDTO {
	parentId: string | null;
	title: string;
	content?: string;
}

/** Частичная правка: не переданное поле не меняется. */
export interface UpdateWikiPageDTO {
	version: number;
	title?: string;
	content?: string;
}

/** Новое место: родитель (null — корень) и номер среди его вложенных. */
export interface MoveWikiPageDTO {
	parentId: string | null;
	position: number;
}
