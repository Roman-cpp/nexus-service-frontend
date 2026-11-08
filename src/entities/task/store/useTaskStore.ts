import {
	type QueryKey,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { createTaskApi } from "../api/create-task-api";
import { deleteTaskApi } from "../api/delete-task-api";
import { listTasksApi } from "../api/list-tasks-api";
import { updateTaskApi } from "../api/update-task-api";
import type { CreateTaskDTO, UpdateTaskDTO } from "../model/task.dto";
import type {
	Task,
	TaskCounts,
	TaskList,
	TaskStatus,
} from "../model/task.type";

// Query Keys — иерархия: сущность → тип → параметры
export const taskKeys = {
	all: ["tasks"] as const,
	lists: () => [...taskKeys.all, "list"] as const,
	list: (status: TaskStatus | null) => [...taskKeys.lists(), status] as const,
	details: () => [...taskKeys.all, "detail"] as const,
	detail: (id: string) => [...taskKeys.details(), id] as const,
};

const EMPTY_COUNTS: TaskCounts = {
	total: 0,
	todo: 0,
	in_progress: 0,
	done: 0,
};

const EMPTY_TASKS: Task[] = [];

type ListSnapshot = [QueryKey, TaskList | undefined][];

interface UseTaskStoreParams {
	/** null — показываются все статусы */
	status: TaskStatus | null;
}

export interface UpdateTaskParams {
	id: string;
	dto: UpdateTaskDTO;
}

/** Переносит единицу между статусами: общее число задач не меняется. */
function moveCount(
	counts: TaskCounts,
	from: TaskStatus,
	to: TaskStatus,
): TaskCounts {
	return {
		...counts,
		[from]: Math.max(0, counts[from] - 1),
		[to]: counts[to] + 1,
	};
}

function dropCount(counts: TaskCounts, status: TaskStatus): TaskCounts {
	return {
		...counts,
		total: Math.max(0, counts.total - 1),
		[status]: Math.max(0, counts[status] - 1),
	};
}

export const useTaskStore = ({ status }: UseTaskStoreParams) => {
	const queryClient = useQueryClient();

	const tasks = useQuery<TaskList>({
		queryKey: taskKeys.list(status),
		queryFn: () => listTasksApi({ status }),
	});

	const cachedLists = (): ListSnapshot =>
		queryClient.getQueriesData<TaskList>({ queryKey: taskKeys.lists() });

	const restoreLists = (snapshot: ListSnapshot | undefined) => {
		for (const [key, list] of snapshot ?? []) {
			queryClient.setQueryData(key, list);
		}
	};

	/**
	 * Правит задачу во всех закешированных списках и пересчитывает счётчики,
	 * чтобы чипы не ждали ответа сервера. Членство в отфильтрованном списке
	 * (задача сменила статус и больше под фильтр не подходит) чинит инвалидация.
	 */
	const patchCachedTask = (id: string, patch: UpdateTaskDTO) => {
		for (const [key, list] of cachedLists()) {
			const current = list?.data.find((task) => task.id === id);
			if (!list || !current) continue;

			const nextStatus = patch.status;

			queryClient.setQueryData<TaskList>(key, {
				...list,
				data: list.data.map((task) =>
					task.id === id ? { ...task, ...patch } : task,
				),
				counts:
					nextStatus && nextStatus !== current.status
						? moveCount(list.counts, current.status, nextStatus)
						: list.counts,
			});
		}
	};

	const removeCachedTask = (id: string) => {
		for (const [key, list] of cachedLists()) {
			const current = list?.data.find((task) => task.id === id);
			if (!list || !current) continue;

			queryClient.setQueryData<TaskList>(key, {
				...list,
				data: list.data.filter((task) => task.id !== id),
				pagination: {
					...list.pagination,
					total: Math.max(0, list.pagination.total - 1),
				},
				counts: dropCount(list.counts, current.status),
			});
		}
	};

	const invalidateLists = () =>
		queryClient.invalidateQueries({ queryKey: taskKeys.lists() });

	const createTask = useMutation({
		mutationFn: (dto: CreateTaskDTO) => createTaskApi(dto),
		onSuccess: () => {
			toast({ title: "Задача добавлена", variant: "success" });
			invalidateLists();
		},
		onError: () => {
			toast({ title: "Не удалось создать задачу", variant: "error" });
		},
	});

	/**
	 * Общая мутация для быстрой смены статуса из строки и для инлайн-правки.
	 * Тоста об успехе нет специально: изменение уже видно в строке, а при
	 * переключении статусов кликами по списку тосты превратились бы в шум.
	 */
	const updateTask = useMutation({
		mutationFn: ({ id, dto }: UpdateTaskParams) => updateTaskApi(id, dto),
		onMutate: async ({ id, dto }) => {
			await queryClient.cancelQueries({ queryKey: taskKeys.lists() });
			const snapshot = cachedLists();
			patchCachedTask(id, dto);
			return { snapshot };
		},
		onError: (_error, _variables, context) => {
			restoreLists(context?.snapshot);
			toast({ title: "Не удалось сохранить задачу", variant: "error" });
		},
		onSettled: (_data, _error, { id }) => {
			invalidateLists();
			// страница задачи могла остаться в кеше — пусть перечитается
			queryClient.invalidateQueries({ queryKey: taskKeys.detail(id) });
		},
	});

	const deleteTask = useMutation({
		mutationFn: async (id: string) => {
			await deleteTaskApi(id);
			return id;
		},
		onMutate: async (id) => {
			await queryClient.cancelQueries({ queryKey: taskKeys.lists() });
			const snapshot = cachedLists();
			removeCachedTask(id);
			return { snapshot };
		},
		onSuccess: () => {
			toast({ title: "Задача удалена", variant: "success" });
		},
		onError: (_error, _id, context) => {
			restoreLists(context?.snapshot);
			toast({ title: "Не удалось удалить задачу", variant: "error" });
		},
		onSettled: invalidateLists,
	});

	return {
		// Данные
		tasks: tasks.data?.data ?? EMPTY_TASKS,
		counts: tasks.data?.counts ?? EMPTY_COUNTS,

		// Статусы запросов
		isTasksLoading: tasks.isLoading,
		isTasksError: tasks.isError,

		// Методы
		createTask: createTask.mutate,
		updateTask: updateTask.mutate,
		deleteTask: deleteTask.mutate,

		// Статусы мутаций
		isCreatingTask: createTask.isPending,
		isSavingTask: updateTask.isPending,
	};
};
