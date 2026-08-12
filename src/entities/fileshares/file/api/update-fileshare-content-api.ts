import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { FileShare } from "../model/file.type";
import { guessTextContentType } from "../lib/createTextFile";
import type { FileSharePayload } from "./type/type";

/**
 * Заменяет содержимое файла на месте.
 *
 * В отличие от «удалить и загрузить заново» сохраняются id, токен и счётчик
 * скачиваний, то есть уже выданные публичные ссылки продолжают работать —
 * ради этого эндпоинт и появился.
 *
 * Тело — сами байты, без multipart: заменяется ровно один файл. Тип уходит
 * заголовком и становится типом файла; charset указываем явно, потому что
 * строка отправляется в UTF-8.
 */
export async function updateFileshareContentApi(
	id: string,
	fileName: string,
	text: string,
): Promise<HttpSuccessResponse<FileShare>> {
	const result = await axiosClientNexus.put<
		HttpSuccessResponse<FileSharePayload>
	>(`/files/${id}/content`, text, {
		headers: {
			"Content-Type": `${guessTextContentType(fileName)}; charset=utf-8`,
		},
		// Как и у загрузки: общий таймаут клиента отсчитывается на весь запрос
		// вместе с отправкой тела и рвёт сохранение большого файла на полпути.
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
