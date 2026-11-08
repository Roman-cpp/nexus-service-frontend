import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { WikiImportResult } from "../model/wiki.type";
import { toWiki } from "./lib/mappers";
import type { WikiImportPayload } from "./type/type";

/** Сервер принимает архив до 64 МБ — проверяем до отправки. */
export const MAX_WIKI_IMPORT_SIZE = 64 * 1024 * 1024;

/**
 * Новые вики из ZIP: выгрузки вики или хранилища Obsidian. name — название,
 * если в архиве одна вики; без него — из имени файла или папки.
 */
export async function importWikiArchiveApi(
	file: File,
	name?: string,
): Promise<WikiImportResult> {
	const form = new FormData();
	form.append("file", file);
	if (name) form.append("name", name);

	const result = await axiosClientNexus.post<
		HttpSuccessResponse<WikiImportPayload>
	>("/wikis/import", form, {
		headers: { "Content-Type": "multipart/form-data" },
		// как у загрузки в «Диск»: общий таймаут в 15 секунд рвал бы отправку
		// архива на полпути
		timeout: 0,
	});

	const p = result.data.data;
	return {
		wikis: p.wikis.map(toWiki),
		pagesCount: p.pages_count,
		skipped: p.skipped ?? [],
		skippedCount: p.skipped_count,
		renamedCount: p.renamed_count,
		attachmentsCount: p.attachments_count ?? 0,
	};
}
