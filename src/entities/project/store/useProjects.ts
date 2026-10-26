import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	createProjectApi,
	deleteProjectApi,
	getProjectApi,
	listProjectsApi,
	type ProjectListFilter,
	updateProjectApi,
} from "../api/projects-api";
import type { UpdateProjectDTO } from "../model/project.dto";

// Query Keys — иерархия: сущность → тип → параметры
export const projectKeys = {
	all: ["projects"] as const,
	lists: () => [...projectKeys.all, "list"] as const,
	list: (filter: ProjectListFilter) =>
		[...projectKeys.lists(), filter] as const,
	detail: (id: string) => [...projectKeys.all, "detail", id] as const,
	topics: (id: string) => [...projectKeys.all, "topics", id] as const,
	tasks: (id: string) => [...projectKeys.all, "tasks", id] as const,
	task: (id: string, taskId: string) =>
		[...projectKeys.all, "task", id, taskId] as const,
};

export function useProjects(filter: ProjectListFilter) {
	return useQuery({
		queryKey: projectKeys.list(filter),
		queryFn: () => listProjectsApi(filter),
	});
}

/** Пустой id — запрос не идёт: проект ещё не выбран. */
export function useProject(id: string) {
	return useQuery({
		queryKey: projectKeys.detail(id),
		queryFn: () => getProjectApi(id),
		enabled: id !== "",
	});
}

/**
 * Создание, правка и удаление проекта — из списка и со страницы проекта.
 * Ответ правки сразу ложится в кеш страницы, списки перечитываются: статус
 * мог увести проект из отфильтрованного списка.
 */
export function useProjectMutations() {
	const queryClient = useQueryClient();
	const invalidateLists = () =>
		queryClient.invalidateQueries({ queryKey: projectKeys.lists() });

	const createProject = useMutation({
		mutationFn: createProjectApi,
		onSuccess: (project) => {
			queryClient.setQueryData(projectKeys.detail(project.id), project);
			invalidateLists();
		},
	});

	const updateProject = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateProjectDTO }) =>
			updateProjectApi(id, dto),
		onSuccess: (project) => {
			queryClient.setQueryData(projectKeys.detail(project.id), project);
			invalidateLists();
		},
	});

	const deleteProject = useMutation({
		mutationFn: (id: string) => deleteProjectApi(id),
		onSuccess: (_data, id) => {
			queryClient.removeQueries({ queryKey: projectKeys.detail(id) });
			queryClient.removeQueries({ queryKey: projectKeys.topics(id) });
			queryClient.removeQueries({ queryKey: projectKeys.tasks(id) });
			invalidateLists();
		},
	});

	return { createProject, updateProject, deleteProject };
}
