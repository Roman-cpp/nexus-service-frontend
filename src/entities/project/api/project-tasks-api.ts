import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type {
	CreateProjectTaskDTO,
	MoveProjectTaskDTO,
	UpdateProjectTaskDTO,
} from "../model/project.dto";
import type { ProjectTask, ProjectTaskItem } from "../model/project.type";
import { toProjectTask, toProjectTaskItem } from "./lib/mappers";
import type { ProjectTaskItemPayload, ProjectTaskPayload } from "./type/type";

/** camelCase → тело запроса; undefined в JSON не попадает, null — очистка. */
function taskBody(dto: UpdateProjectTaskDTO) {
	return {
		title: dto.title,
		description: dto.description,
		topic_id: dto.topicId,
		status: dto.status,
		priority: dto.priority,
		due_on: dto.dueOn,
		project_id: dto.projectId,
	};
}

/** Все задачи проекта без описаний: группирует и фильтрует клиент. */
export async function listProjectTasksApi(
	projectId: string,
): Promise<ProjectTaskItem[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<ProjectTaskItemPayload[]>
	>(`/projects/${projectId}/tasks`);
	return result.data.data.map(toProjectTaskItem);
}

export async function getProjectTaskApi(
	projectId: string,
	taskId: string,
): Promise<ProjectTask> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<ProjectTaskPayload>
	>(`/projects/${projectId}/tasks/${taskId}`);
	return toProjectTask(result.data.data);
}

export async function createProjectTaskApi(
	projectId: string,
	dto: CreateProjectTaskDTO,
): Promise<ProjectTask> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<ProjectTaskPayload>
	>(`/projects/${projectId}/tasks`, taskBody(dto));
	return toProjectTask(result.data.data);
}

export async function updateProjectTaskApi(
	projectId: string,
	taskId: string,
	dto: UpdateProjectTaskDTO,
): Promise<ProjectTask> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<ProjectTaskPayload>
	>(`/projects/${projectId}/tasks/${taskId}`, taskBody(dto));
	return toProjectTask(result.data.data);
}

export async function moveProjectTaskApi(
	projectId: string,
	taskId: string,
	dto: MoveProjectTaskDTO,
): Promise<ProjectTask> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<ProjectTaskPayload>
	>(`/projects/${projectId}/tasks/${taskId}/move`, {
		topic_id: dto.topicId,
		after_id: dto.afterId,
	});
	return toProjectTask(result.data.data);
}

export async function deleteProjectTaskApi(
	projectId: string,
	taskId: string,
): Promise<void> {
	await axiosClientNexus.delete(`/projects/${projectId}/tasks/${taskId}`);
}
