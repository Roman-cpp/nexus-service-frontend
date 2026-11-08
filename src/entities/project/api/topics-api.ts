import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { ProjectTopic } from "../model/project.type";
import { toProjectTopic } from "./lib/mappers";
import type { ProjectTopicPayload } from "./type/type";

export async function listTopicsApi(
	projectId: string,
): Promise<ProjectTopic[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<ProjectTopicPayload[]>
	>(`/projects/${projectId}/topics`);
	return result.data.data.map(toProjectTopic);
}

export async function createTopicApi(
	projectId: string,
	name: string,
): Promise<ProjectTopic> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<ProjectTopicPayload>
	>(`/projects/${projectId}/topics`, { name });
	return toProjectTopic(result.data.data);
}

export async function renameTopicApi(
	projectId: string,
	topicId: string,
	name: string,
): Promise<ProjectTopic> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<ProjectTopicPayload>
	>(`/projects/${projectId}/topics/${topicId}`, { name });
	return toProjectTopic(result.data.data);
}

/** afterId null — в начало списка тем. */
export async function moveTopicApi(
	projectId: string,
	topicId: string,
	afterId: string | null,
): Promise<ProjectTopic> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<ProjectTopicPayload>
	>(`/projects/${projectId}/topics/${topicId}/move`, { after_id: afterId });
	return toProjectTopic(result.data.data);
}

/** withTasks false — задачи темы уходят в «Без темы». */
export async function deleteTopicApi(
	projectId: string,
	topicId: string,
	withTasks: boolean,
): Promise<void> {
	await axiosClientNexus.delete(`/projects/${projectId}/topics/${topicId}`, {
		params: withTasks ? { with_tasks: true } : undefined,
	});
}
