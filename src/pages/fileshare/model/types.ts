export type FileType =
	| "pdf"
	| "img"
	| "doc"
	| "zip"
	| "vid"
	| "aud"
	| "md"
	| "txt";
export type AccessType = "public" | "private";
export type StatusColor = "green" | "blue" | "amber";

export interface FileItem {
	id: string;
	token: string;
	name: string;
	size: string;
	date: string;
	downloads: number;
	type: FileType;
	access: AccessType;
}

export interface Transfer {
	id: string;
	name: string;
	size: string;
	time: string;
	status: StatusColor;
}
