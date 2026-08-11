import { axiosClientNexus } from "@/core/http-client";
import type { Catalog, UpdateCatalogDTO } from "../model/catalog.type";
import type { CatalogPayload } from "./type/type";

/**
 * Переименование и перенос каталога.
 *
 * Поля собираются вручную, потому что у parentId значимы три состояния:
 * его нет — родитель не меняется, `null` — каталог уезжает в корень, строка —
 * к конкретному родителю. Отдать весь dto целиком нельзя: JSON.stringify
 * выбрасывает undefined, и «в корень» стало бы неотличимо от «не трогать».
 */
export async function updateCatalogApi(
	id: string,
	dto: UpdateCatalogDTO,
): Promise<Catalog> {
	const body: Record<string, unknown> = {};
	if (dto.name !== undefined) body.name = dto.name;
	if (dto.parentId !== undefined) body.parent_id = dto.parentId;

	const result = await axiosClientNexus.put<CatalogPayload>(
		`/catalogs/${id}`,
		body,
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
