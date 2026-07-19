import { axiosClientNexus } from "@/core/http-client";
import type { FileShareList } from "../model/file.type";
import type { FileShareListPayload } from "./type/type";

interface ListParams {
	page?: number;
	limit?: number;
	catalogId?: string | null;
}

export async function listFilesharesApi(
	params?: ListParams,
): Promise<FileShareList> {
	const result = await axiosClientNexus.get<FileShareListPayload>("/files", {
		params: {
			page: params?.page,
			limit: params?.limit,
			catalog_id: params?.catalogId ?? undefined,
		},
	});

	const raw = result.data;

	return {
		data: raw.data.map((p) => ({
			id: p.id,
			fileName: p.file_name,
			size: p.size,
			contentType: p.content_type,
			token: p.token,
			catalogId: p.catalog_id ?? null,
			downloads: p.downloads,
			createdAt: p.created_at,
		})),
		pagination: {
			total: raw.pagination.total,
			page: raw.pagination.page,
			limit: raw.pagination.limit,
			totalPages: raw.pagination.total_pages,
		},
	};
}
