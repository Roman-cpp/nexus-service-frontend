import { axiosClientNexus } from "@/core/http-client";

/** recursive — вместе с вложенными; без него сервер их не тронет (409). */
export async function deleteWikiPageApi(
	wikiId: string,
	id: string,
	recursive: boolean,
): Promise<void> {
	await axiosClientNexus.delete(`/wikis/${wikiId}/pages/${id}`, {
		params: recursive ? { recursive: true } : undefined,
	});
}
