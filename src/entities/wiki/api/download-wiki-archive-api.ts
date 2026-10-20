import { axiosClientNexus } from "@/core/http-client";
import { parseContentDispositionFileName } from "@/shared/lib";

/**
 * Архив одной вики (wikiId) или всех разом — папка на вики. Собирается на
 * бэкенде потоком и может идти дольше обычного запроса — как и у архива
 * «Диска», таймаут снят.
 */
export async function downloadWikiArchiveApi(wikiId?: string): Promise<void> {
	const path = wikiId ? `/wikis/${wikiId}/archive` : "/wikis/archive";
	const result = await axiosClientNexus.get<Blob>(path, {
		responseType: "blob",
		timeout: 0,
	});

	const disposition = result.headers["content-disposition"] as
		| string
		| undefined;

	const url = URL.createObjectURL(result.data);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = parseContentDispositionFileName(disposition) ?? "wiki.zip";
	anchor.click();
	URL.revokeObjectURL(url);
}
