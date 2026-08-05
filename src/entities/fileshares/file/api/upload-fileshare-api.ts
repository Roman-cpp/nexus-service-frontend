import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { FileShare, UploadFileShareDTO } from "../model/file.type";
import type { FileSharePayload } from "./type/type";

export async function uploadFileshareApi(
	dto: UploadFileShareDTO,
): Promise<HttpSuccessResponse<FileShare>> {
	const form = new FormData();
	form.append("file", dto.file);
	if (dto.catalogId) form.append("catalog_id", dto.catalogId);
	if (dto.expiresAt !== undefined) form.append("expires_at", dto.expiresAt);
	if (dto.maxDownloads !== undefined)
		form.append("max_downloads", String(dto.maxDownloads));

	const result = await axiosClientNexus.post<
		HttpSuccessResponse<FileSharePayload>
	>("/files", form, {
		headers: { "Content-Type": "multipart/form-data" },
		// Общий таймаут клиента (15 с) отсчитывается на весь запрос, включая
		// отправку тела, и рвёт загрузку на полпути: с телефона по мобильной
		// сети в 15 секунд укладывается разве что фотография. Ждём столько,
		// сколько нужно, — обрыв связи запрос всё равно завершит ошибкой.
		timeout: 0,
	});

	const p = result.data.data;

	return {
		data: {
			id: p.id,
			fileName: p.file_name,
			size: p.size,
			contentType: p.content_type,
			token: p.token,
			catalogId: p.catalog_id ?? null,
			expiresAt: p.expires_at,
			maxDownloads: p.max_downloads,
			downloads: p.downloads,
			createdAt: p.created_at,
		},
	};
}
