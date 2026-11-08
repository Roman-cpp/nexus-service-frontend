import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import {
	createProjectTaskApi,
	deleteProjectTaskApi,
	listProjectTasksApi,
	moveProjectTaskApi,
	updateProjectTaskApi,
} from "../api/project-tasks-api";
import {
	createTopicApi,
	deleteTopicApi,
	listTopicsApi,
	moveTopicApi,
	renameTopicApi,
} from "../api/topics-api";
import { byPosition, positionAfter } from "../lib/order";
import type {
	CreateProjectTaskDTO,
	MoveProjectTaskDTO,
	UpdateProjectTaskDTO,
} from "../model/project.dto";
import type { ProjectTaskItem, ProjectTopic } from "../model/project.type";
import { projectKeys } from "./useProjects";

/**
 * Темы и задачи страницы проекта. Галочка, перетаскивание и переименование
 * не ждут сервер: кеш правится сразу, при ошибке возвращается снимок.
 * Счётчики проекта (прогресс, просроченные) перечитываются после каждой
 * правки задач.
 */
export function useProjectBoard(projectId: string) {
	const queryClient = useQueryClient();
	const topicsKey = projectKeys.topics(projectId);
	const tasksKey = projectKeys.tasks(projectId);

	const topics = useQuery({
		queryKey: topicsKey,
		queryFn: () => listTopicsApi(projectId),
	});
	const tasks = useQuery({
		queryKey: tasksKey,
		queryFn: () => listProjectTasksApi(projectId),
	});

	const invalidateCounts = () => {
		queryClient.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
		queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
	};

	/** Правит кеш и отдаёт снимок для отката. */
	async function patch<T>(key: readonly unknown[], fn: (list: T[]) => T[]) {
		await queryClient.cancelQueries({ queryKey: key });
		const snapshot = queryClient.getQueryData<T[]>(key);
		if (snapshot) queryClient.setQueryData<T[]>(key, fn(snapshot));
		return { key, snapshot };
	}

	function rollback(
		context: { key: readonly unknown[]; snapshot: unknown } | undefined,
		message: string,
	) {
		if (context?.snapshot) {
			queryClient.setQueryData(context.key, context.snapshot);
		}
		toast({ title: message, variant: "error" });
	}

	const createTopic = useMutation({
		mutationFn: (name: string) => createTopicApi(projectId, name),
		onSuccess: (topic) =>
			queryClient.setQueryData<ProjectTopic[]>(topicsKey, (list) =>
				list ? [...list, topic] : [topic],
			),
	});

	const renameTopic = useMutation({
		mutationFn: ({ id, name }: { id: string; name: string }) =>
			renameTopicApi(projectId, id, name),
		onSuccess: (topic) =>
			queryClient.setQueryData<ProjectTopic[]>(topicsKey, (list) =>
				list?.map((t) => (t.id === topic.id ? topic : t)),
			),
	});

	const moveTopic = useMutation({
		mutationFn: ({ id, afterId }: { id: string; afterId: string | null }) =>
			moveTopicApi(projectId, id, afterId),
		onMutate: ({ id, afterId }) =>
			patch<ProjectTopic>(topicsKey, (list) => {
				const ordered = [...list].sort(byPosition);
				const position = positionAfter(ordered, id, afterId);
				return ordered
					.map((t) => (t.id === id ? { ...t, position } : t))
					.sort(byPosition);
			}),
		onError: (_e, _v, context) =>
			rollback(context, "Не удалось переставить тему"),
		onSettled: () => queryClient.invalidateQueries({ queryKey: topicsKey }),
	});

	const deleteTopic = useMutation({
		mutationFn: ({ id, withTasks }: { id: string; withTasks: boolean }) =>
			deleteTopicApi(projectId, id, withTasks),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: topicsKey });
			queryClient.invalidateQueries({ queryKey: tasksKey });
			invalidateCounts();
		},
	});

	const createTask = useMutation({
		mutationFn: (dto: CreateProjectTaskDTO) =>
			createProjectTaskApi(projectId, dto),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: tasksKey });
			invalidateCounts();
		},
	});

	const updateTask = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateProjectTaskDTO }) =>
			updateProjectTaskApi(projectId, id, dto),
		onMutate: ({ id, dto }) =>
			patch<ProjectTaskItem>(tasksKey, (list) =>
				list.map((t) =>
					t.id === id
						? {
								...t,
								...(dto.title !== undefined && { title: dto.title }),
								...(dto.status && { status: dto.status }),
								...(dto.priority && { priority: dto.priority }),
							}
						: t,
				),
			),
		onError: (_e, _v, context) =>
			rollback(context, "Не удалось сохранить задачу"),
		onSettled: (_data, _error, { id }) => {
			queryClient.invalidateQueries({ queryKey: tasksKey });
			queryClient.invalidateQueries({
				queryKey: projectKeys.task(projectId, id),
			});
			invalidateCounts();
		},
	});

	const moveTask = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: MoveProjectTaskDTO }) =>
			moveProjectTaskApi(projectId, id, dto),
		onMutate: ({ id, dto }) =>
			patch<ProjectTaskItem>(tasksKey, (list) => {
				const group = list
					.filter((t) => t.topicId === dto.topicId)
					.sort(byPosition);
				const position = positionAfter(group, id, dto.afterId);
				return list.map((t) =>
					t.id === id ? { ...t, topicId: dto.topicId, position } : t,
				);
			}),
		onError: (_e, _v, context) =>
			rollback(context, "Не удалось переместить задачу"),
		onSettled: (_data, _error, { id }) => {
			queryClient.invalidateQueries({ queryKey: tasksKey });
			queryClient.invalidateQueries({
				queryKey: projectKeys.task(projectId, id),
			});
		},
	});

	const deleteTask = useMutation({
		mutationFn: (id: string) => deleteProjectTaskApi(projectId, id),
		onMutate: (id) =>
			patch<ProjectTaskItem>(tasksKey, (list) =>
				list.filter((t) => t.id !== id),
			),
		onError: (_e, _v, context) =>
			rollback(context, "Не удалось удалить задачу"),
		onSettled: invalidateCounts,
	});

	return {
		topics,
		tasks,
		createTopic,
		renameTopic,
		moveTopic,
		deleteTopic,
		createTask,
		updateTask,
		moveTask,
		deleteTask,
	};
}
