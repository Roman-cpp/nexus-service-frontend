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
	name: string;
}
