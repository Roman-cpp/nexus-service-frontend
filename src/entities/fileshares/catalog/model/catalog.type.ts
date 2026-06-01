export interface Catalog {
	id: string;
	name: string;
	parentId: string | null;
	itemCount: number;
}
