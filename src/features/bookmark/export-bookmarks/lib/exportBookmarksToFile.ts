import { listBookmarksApi } from "@/entities/bookmark/bookmark";
import { listGroupsApi } from "@/entities/bookmark/group";

const PAGE_LIMIT = 200;

export interface BookmarksExportFile {
	version: 1;
	exportedAt: string;
	groups: { name: string }[];
	bookmarks: {
		url: string;
		title: string;
		description: string;
		group: string | null;
		tags: string[];
	}[];
}

/** Тянет все каталоги и закладки постранично — API отдаёт закладки с лимитом. */
export async function buildBookmarksExportFile(): Promise<BookmarksExportFile> {
	const groupsResult = await listGroupsApi();
	const groupNameById = new Map(groupsResult.data.map((g) => [g.id, g.name]));

	const bookmarks: BookmarksExportFile["bookmarks"] = [];
	let page = 1;
	let totalPages = 1;

	do {
		const list = await listBookmarksApi({ page, limit: PAGE_LIMIT });
		totalPages = list.pagination.totalPages;

		for (const bm of list.data) {
			bookmarks.push({
				url: bm.url,
				title: bm.title,
				description: bm.description,
				group: bm.groupId ? (groupNameById.get(bm.groupId) ?? null) : null,
				tags: bm.tags.map((t) => t.name),
			});
		}

		page++;
	} while (page <= totalPages);

	return {
		version: 1,
		exportedAt: new Date().toISOString(),
		groups: groupsResult.data.map((g) => ({ name: g.name })),
		bookmarks,
	};
}

export function downloadBookmarksExportFile(file: BookmarksExportFile): void {
	const blob = new Blob([JSON.stringify(file, null, 2)], {
		type: "application/json",
	});
	const url = URL.createObjectURL(blob);

	const link = document.createElement("a");
	link.href = url;
	link.download = `bookmarks-${file.exportedAt.slice(0, 10)}.json`;
	link.click();

	URL.revokeObjectURL(url);
}
