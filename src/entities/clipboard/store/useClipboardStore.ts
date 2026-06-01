import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { createClipboardApi } from "../api/create-clipboard-api";
import { deleteClipboardApi } from "../api/delete-clipboard-api";
import { getClipboardsApi } from "../api/get-clipboards-api";
import type {
	ClipboardItem,
	CreateClipboardItemDTO,
} from "../model/clipboard.type";

// 1. Query Keys — иерархия: сущность → тип → параметры
export const clipboardKeys = {
	all: ["clipboards"] as const,
	lists: () => [...clipboardKeys.all, "list"] as const,
	list: () => [...clipboardKeys.lists()] as const,
	details: () => [...clipboardKeys.all, "detail"] as const,
	detail: (id: string) => [...clipboardKeys.details(), id] as const,
};

export const useClipboardStore = () => {
	const queryClient = useQueryClient();

	// 2. Запросы
	const clipboardItems = useQuery<ClipboardItem[]>({
		queryKey: clipboardKeys.list(),
		queryFn: async () => (await getClipboardsApi()).data,
	});

	// 3. Мутации
	const createClipboard = useMutation({
		mutationFn: async (dto: CreateClipboardItemDTO) =>
			(await createClipboardApi(dto)).data,
		onSuccess: () => {
			toast({ title: "Сохранено", variant: "success" });
			queryClient.invalidateQueries({ queryKey: clipboardKeys.lists() });
		},
		onError: () => {
			toast({ title: "Ошибка сохранения", variant: "error" });
		},
	});

	const deleteClipboard = useMutation({
		mutationFn: async (deletedId: string) => {
			await deleteClipboardApi(deletedId);
			return deletedId;
		},
		onSuccess: (deletedId) => {
			toast({ title: "Удалено", variant: "success" });
			queryClient.removeQueries({ queryKey: clipboardKeys.detail(deletedId) });
			queryClient.invalidateQueries({ queryKey: clipboardKeys.lists() });
		},
		onError: () => {
			toast({ title: "Ошибка удаления", variant: "error" });
		},
	});

	// 4. Плоский возвращаемый интерфейс
	return {
		// Данные
		clipboardItems: clipboardItems.data ?? [],

		// Статусы запросов
		isClipboardsLoading: clipboardItems.isLoading,
		isClipboardsError: clipboardItems.isError,

		// Методы
		createClipboard: createClipboard.mutate,
		deleteClipboard: deleteClipboard.mutate,

		// Статусы мутаций
		isCreating: createClipboard.isPending,
		isDeleting: deleteClipboard.isPending,
	};
};
