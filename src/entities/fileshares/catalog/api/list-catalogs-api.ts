import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Catalog } from "../model/catalog.type";
import type { CatalogPayload } from "./type/type";

export async function listCatalogsApi(
	parentId: string | null,
): Promise<HttpSuccessResponse<Catalog[]>> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<CatalogPayload[]>
	>("/catalogs", {
		params: parentId ? { parent_id: parentId } : undefined,
	});

	return {
		data: result.data.data.map((p) => ({
			id: p.id,
			name: p.name,
			parentId: p.parent_id ?? null,
			createdAt: p.created_at,
			updatedAt: p.updated_at,
		})),
	};
}
