import { axiosClientNexus } from "@/core/http-client";
import type { Catalog, UpdateCatalogDTO } from "../model/catalog.type";
import type { CatalogPayload } from "./type/type";

export async function updateCatalogApi(
	id: string,
	dto: UpdateCatalogDTO,
): Promise<Catalog> {
	const result = await axiosClientNexus.put<CatalogPayload>(
		`/catalogs/${id}`,
		{ name: dto.name },
	);

	const p = result.data;

	return {
		id: p.id,
		name: p.name,
		parentId: p.parent_id ?? null,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}
