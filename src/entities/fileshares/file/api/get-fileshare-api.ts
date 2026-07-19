import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { FileShare } from "../model/file.type";
import type { FileSharePayload } from "./type/type";

export async function getFileshareApi(
	id: string,
): Promise<HttpSuccessResponse<FileShare>> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<FileSharePayload>
	>(`/files/${id}`);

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
