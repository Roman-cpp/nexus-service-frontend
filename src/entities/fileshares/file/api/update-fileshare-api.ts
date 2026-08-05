import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { FileShare, UpdateFileShareDTO } from "../model/file.type";
import type { FileSharePayload } from "./type/type";

/**
 * Переименование и перенос файла.
 *
 * Поля собираются вручную, потому что у catalogId значимы три состояния:
 * его нет — каталог не меняется, `null` — файл уезжает в корень, строка —
 * в конкретный каталог. Отдать весь dto целиком нельзя: JSON.stringify
 * выбрасывает undefined, и «в корень» стало бы неотличимо от «не трогать».
 */
export async function updateFileshareApi(
	id: string,
	dto: UpdateFileShareDTO,
): Promise<HttpSuccessResponse<FileShare>> {
	const body: Record<string, unknown> = {};
	if (dto.fileName !== undefined) body.file_name = dto.fileName;
	if (dto.catalogId !== undefined) body.catalog_id = dto.catalogId;

	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<FileSharePayload>
	>(`/files/${id}`, body);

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
