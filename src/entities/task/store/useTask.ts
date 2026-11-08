import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteTaskApi } from "../api/delete-task-api";
import { getTaskApi } from "../api/get-task-api";
import { updateTaskApi } from "../api/update-task-api";
import type { UpdateTaskDTO } from "../model/task.dto";
import { taskKeys } from "./useTaskStore";

/** Одна задача — для её страницы. */
export function useTask(id: string) {
	return useQuery({
		queryKey: taskKeys.detail(id),
		queryFn: () => getTaskApi(id),
	});
}

/**
 * Правка и удаление со страницы задачи. Ответ сервера сразу ложится в кеш
 * страницы, списки со счётчиками перечитываются — статус мог увести задачу
 * из отфильтрованного списка.
 */
export function useTaskMutations() {
	const queryClient = useQueryClient();
	const invalidateLists = () =>
		queryClient.invalidateQueries({ queryKey: taskKeys.lists() });

	const updateTask = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateTaskDTO }) =>
			updateTaskApi(id, dto),
		onSuccess: (task) => {
			queryClient.setQueryData(taskKeys.detail(task.id), task);
			invalidateLists();
		},
	});

	const deleteTask = useMutation({
		mutationFn: (id: string) => deleteTaskApi(id),
		onSuccess: (_data, id) => {
			queryClient.removeQueries({ queryKey: taskKeys.detail(id) });
			invalidateLists();
		},
	});

	return { updateTask, deleteTask };
}
