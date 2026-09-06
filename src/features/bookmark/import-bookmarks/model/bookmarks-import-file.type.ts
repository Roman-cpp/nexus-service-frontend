export interface BookmarksImportFile {
	groups: { name: string }[];
	bookmarks: {
		url: string;
		title: string;
		description?: string;
		group: string | null;
		tags: string[];
	}[];
}
