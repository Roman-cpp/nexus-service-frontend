import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Catalog, CreateCatalogDTO } from "../model/catalog.type";
import type { CatalogPayload } from "./type/type";

export async function createCatalogApi(
	dto: CreateCatalogDTO,
): Promise<HttpSuccessResponse<Catalog>> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<CatalogPayload>
	>("/catalogs", {
		name: dto.name,
		parent_id: dto.parentId ?? null,
	});

	const p = result.data.data;

	return {
		data: {
			id: p.id,
			name: p.name,
			parentId: p.parent_id ?? null,
			createdAt: p.created_at,
			updatedAt: p.updated_at,
		},
	};
}
