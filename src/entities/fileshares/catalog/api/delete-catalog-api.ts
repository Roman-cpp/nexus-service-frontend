import { axiosClientNexus } from "@/core/http-client";

export async function deleteCatalogApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/catalogs/${id}`);
}
