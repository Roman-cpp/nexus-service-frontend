import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { deleteFileshareApi } from "../api/delete-fileshare-api";
import { getFileshareApi } from "../api/get-fileshare-api";
import { listFilesharesApi } from "../api/list-fileshares-api";
import { uploadFileshareApi } from "../api/upload-fileshare-api";
import type {
	FileShare,
	FileShareList,
	UploadFileShareDTO,
} from "../model/file.type";

interface FileshareFilters {
	page?: number;
	limit?: number;
	catalogId?: string | null;
}

// 1. Query Keys — иерархия: сущность → тип → параметры
export const fileshareKeys = {
	all: ["fileshares"] as const,
	lists: () => [...fileshareKeys.all, "list"] as const,
	list: (filters: FileshareFilters) =>
		[...fileshareKeys.lists(), filters] as const,
	details: () => [...fileshareKeys.all, "detail"] as const,
	detail: (id: string) => [...fileshareKeys.details(), id] as const,
	texts: () => [...fileshareKeys.all, "text"] as const,
	text: (token: string) => [...fileshareKeys.texts(), token] as const,
	blobs: () => [...fileshareKeys.all, "blob"] as const,
	blob: (token: string) => [...fileshareKeys.blobs(), token] as const,
};

interface UseFileshareStoreParams {
	id?: string;
	filters?: FileshareFilters;
}

export const useFileshareStore = ({
	id,
	filters,
}: UseFileshareStoreParams = {}) => {
	const queryClient = useQueryClient();

	// 2. Запросы
	const fileshares = useQuery<FileShareList>({
		queryKey: fileshareKeys.list(filters ?? {}),
		queryFn: () => listFilesharesApi(filters),
	});

	const fileshare = useQuery<FileShare>({
		queryKey: fileshareKeys.detail(id ?? ""),
		queryFn: async () => (await getFileshareApi(id ?? "")).data,
		enabled: Boolean(id),
	});

	// 3. Мутации
	const uploadFileshare = useMutation({
		mutationFn: async (dto: UploadFileShareDTO) =>
			(await uploadFileshareApi(dto)).data,
		onSuccess: (_data, vars) => {
			toast({
				title: "Файл загружен",
				description: vars.file.name,
				variant: "success",
			});
			queryClient.invalidateQueries({ queryKey: fileshareKeys.lists() });
		},
		onError: (_error, vars) => {
			toast({
				title: "Ошибка загрузки",
				description: vars.file.name,
				variant: "error",
			});
		},
	});

	const deleteFileshare = useMutation({
		mutationFn: async (deletedId: string) => {
			await deleteFileshareApi(deletedId);
			return deletedId;
		},
		onSuccess: (deletedId) => {
			toast({ title: "Удалено", variant: "success" });
			queryClient.removeQueries({ queryKey: fileshareKeys.detail(deletedId) });
			queryClient.invalidateQueries({ queryKey: fileshareKeys.lists() });
		},
		onError: () => {
			toast({ title: "Ошибка удаления", variant: "error" });
		},
	});

	// 4. Плоский возвращаемый интерфейс
	return {
		// Данные
		files: fileshares.data?.data ?? [],
		pagination: fileshares.data?.pagination ?? null,
		file: fileshare.data ?? null,

		// Статусы запросов
		isFilesharesLoading: fileshares.isLoading,
		isFilesharesError: fileshares.isError,
		isFileshareLoading: fileshare.isLoading,
		isFileshareError: fileshare.isError,

		// Методы
		uploadFileshare: uploadFileshare.mutate,
		deleteFileshare: deleteFileshare.mutate,

		// Статусы мутаций
		isUploading: uploadFileshare.isPending,
		isDeleting: deleteFileshare.isPending,
	};
};
