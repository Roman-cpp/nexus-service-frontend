import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { deleteFileshareApi } from "../api/delete-fileshare-api";
import { getFileshareApi } from "../api/get-fileshare-api";
import { listFilesharesApi } from "../api/list-fileshares-api";
import { updateFileshareApi } from "../api/update-fileshare-api";
import { uploadFileshareApi } from "../api/upload-fileshare-api";
import { describeUploadError } from "../lib/describeUploadError";
import { validateUploadFile } from "../lib/validateUploadFile";
import type {
	FileShare,
	FileShareList,
	UpdateFileShareDTO,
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
		mutationFn: async (dto: UploadFileShareDTO) => {
			const problem = validateUploadFile(dto.file, {
				allowEmpty: dto.allowEmpty,
			});
			if (problem) throw new Error(problem);

			return (await uploadFileshareApi(dto)).data;
		},
		onSuccess: (_data, vars) => {
			toast({
				title: "Файл загружен",
				description: vars.file.name,
				variant: "success",
			});
			queryClient.invalidateQueries({ queryKey: fileshareKeys.lists() });
		},
		onError: (error, vars) => {
			toast({
				title: `Не удалось загрузить «${vars.file.name}»`,
				description: describeUploadError(error),
				variant: "error",
			});
		},
	});

	/**
	 * Переименование и перенос. Инвалидируются все списки: при переносе
	 * меняется содержимое сразу двух каталогов — исходного и целевого.
	 */
	const updateFileshare = useMutation({
		mutationFn: async ({
			id: fileId,
			dto,
		}: {
			id: string;
			dto: UpdateFileShareDTO;
		}) => (await updateFileshareApi(fileId, dto)).data,
		onSuccess: (updated, vars) => {
			toast({
				title:
					vars.dto.catalogId !== undefined
						? "Файл перемещён"
						: "Файл переименован",
				description: updated.fileName,
				variant: "success",
			});
			queryClient.invalidateQueries({
				queryKey: fileshareKeys.detail(updated.id),
			});
			queryClient.invalidateQueries({ queryKey: fileshareKeys.lists() });
		},
		onError: (_error, vars) => {
			toast({
				title:
					vars.dto.catalogId !== undefined
						? "Не удалось переместить файл"
						: "Не удалось переименовать файл",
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
		updateFileshare: updateFileshare.mutate,
		deleteFileshare: deleteFileshare.mutate,

		// Статусы мутаций
		isUploading: uploadFileshare.isPending,
		isUpdating: updateFileshare.isPending,
		isDeleting: deleteFileshare.isPending,
	};
};
