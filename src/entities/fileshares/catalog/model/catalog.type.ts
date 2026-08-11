export interface Catalog {
	id: string;
	name: string;
	parentId: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface CreateCatalogDTO {
	name: string;
	parentId?: string | null;
}

export interface UpdateCatalogDTO {
	/** Не передано — имя не меняется */
	name?: string;
	/**
	 * Не передано — каталог остаётся на месте, `null` — переезжает в корень,
	 * строка — к конкретному родителю.
	 */
	parentId?: string | null;
}
