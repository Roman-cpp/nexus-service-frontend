import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	deleteProjectTaskApi,
	getProjectTaskApi,
	updateProjectTaskApi,
} from "../api/project-tasks-api";
import type { UpdateProjectTaskDTO } from "../model/project.dto";
import { projectKeys } from "./useProjects";

/** Задача проекта целиком — для её страницы. */
export function useProjectTask(projectId: string, taskId: string) {
	return useQuery({
		queryKey: projectKeys.task(projectId, taskId),
		queryFn: () => getProjectTaskApi(projectId, taskId),
	});
}

/**
 * Правка и удаление со страницы задачи. После переноса в другой проект
 * задача живёт под новым ключом — страница переходит по новому адресу.
 */
export function useProjectTaskMutations(projectId: string) {
	const queryClient = useQueryClient();

	const invalidateProject = (id: string) => {
		queryClient.invalidateQueries({ queryKey: projectKeys.tasks(id) });
		queryClient.invalidateQueries({ queryKey: projectKeys.detail(id) });
		queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
	};

	const updateTask = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateProjectTaskDTO }) =>
			updateProjectTaskApi(projectId, id, dto),
		onSuccess: (task) => {
			queryClient.setQueryData(projectKeys.task(task.projectId, task.id), task);
			if (task.projectId !== projectId) {
				queryClient.removeQueries({
					queryKey: projectKeys.task(projectId, task.id),
				});
				invalidateProject(task.projectId);
			}
			invalidateProject(projectId);
		},
	});

	const deleteTask = useMutation({
		mutationFn: (id: string) => deleteProjectTaskApi(projectId, id),
		onSuccess: (_data, id) => {
			queryClient.removeQueries({ queryKey: projectKeys.task(projectId, id) });
			invalidateProject(projectId);
		},
	});

	return { updateTask, deleteTask };
}
