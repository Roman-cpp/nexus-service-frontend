import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { createCatalogApi } from "../api/create-catalog-api";
import { deleteCatalogApi } from "../api/delete-catalog-api";
import { listCatalogsApi } from "../api/list-catalogs-api";
import { updateCatalogApi } from "../api/update-catalog-api";
import type { Catalog, CreateCatalogDTO, UpdateCatalogDTO } from "../model/catalog.type";

export const catalogKeys = {
	all: ["catalogs"] as const,
	lists: () => [...catalogKeys.all, "list"] as const,
	list: (parentId: string | null) =>
		[...catalogKeys.lists(), parentId] as const,
};

interface UseCatalogStoreParams {
	parentId: string | null;
}

export const useCatalogStore = ({ parentId }: UseCatalogStoreParams) => {
	const queryClient = useQueryClient();

	const catalogs = useQuery<Catalog[]>({
		queryKey: catalogKeys.list(parentId),
		queryFn: async () => (await listCatalogsApi(parentId)).data,
	});

	const createCatalog = useMutation({
		mutationFn: async (dto: CreateCatalogDTO) =>
			(await createCatalogApi(dto)).data,
		onSuccess: () => {
			toast({ title: "Каталог создан", variant: "success" });
			queryClient.invalidateQueries({ queryKey: catalogKeys.lists() });
		},
		onError: (error: unknown) => {
			const description =
				error instanceof Error ? error.message : undefined;
			toast({
				title: "Ошибка создания каталога",
				description,
				variant: "error",
			});
		},
	});

	const renameCatalog = useMutation({
		mutationFn: async ({ id, dto }: { id: string; dto: UpdateCatalogDTO }) =>
			updateCatalogApi(id, dto),
		onSuccess: () => {
			toast({ title: "Каталог переименован", variant: "success" });
			queryClient.invalidateQueries({ queryKey: catalogKeys.lists() });
		},
		onError: () => {
			toast({ title: "Ошибка переименования", variant: "error" });
		},
	});

	const deleteCatalog = useMutation({
		mutationFn: async (id: string) => {
			await deleteCatalogApi(id);
			return id;
		},
		onSuccess: () => {
			toast({ title: "Каталог удалён", variant: "success" });
			queryClient.invalidateQueries({ queryKey: catalogKeys.lists() });
		},
		onError: () => {
			toast({
				title: "Не удалось удалить каталог",
				description: "Каталог не пуст",
				variant: "error",
			});
		},
	});

	return {
		catalogs: catalogs.data ?? [],
		isCatalogsLoading: catalogs.isLoading,
		isCatalogsError: catalogs.isError,

		createCatalog: createCatalog.mutate,
		renameCatalog: renameCatalog.mutate,
		deleteCatalog: deleteCatalog.mutate,

		isCreatingCatalog: createCatalog.isPending,
		isRenamingCatalog: renameCatalog.isPending,
		isDeletingCatalog: deleteCatalog.isPending,
	};
};
