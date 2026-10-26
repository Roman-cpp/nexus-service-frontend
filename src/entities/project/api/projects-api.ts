import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import { todayDayKey } from "../lib/days";
import type { CreateProjectDTO, UpdateProjectDTO } from "../model/project.dto";
import type { Project, ProjectSummary } from "../model/project.type";
import { toProject, toProjectSummary } from "./lib/mappers";
import type { ProjectPayload, ProjectSummaryPayload } from "./type/type";

/**
 * Фильтр списка чипами. «Все» — все, кроме архива: архивные проекты
 * показывает только свой фильтр.
 */
export type ProjectListFilter = "active" | "done" | "archived" | "all";

const FILTER_STATUS: Record<ProjectListFilter, string | undefined> = {
	active: "active,paused",
	done: "done",
	archived: "archived",
	all: undefined,
};

export async function listProjectsApi(
	filter: ProjectListFilter,
): Promise<ProjectSummary[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<ProjectSummaryPayload[]>
	>("/projects", {
		params: { status: FILTER_STATUS[filter], today: todayDayKey() },
	});
	return result.data.data.map(toProjectSummary);
}

export async function getProjectApi(id: string): Promise<Project> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<ProjectPayload>
	>(`/projects/${id}`, { params: { today: todayDayKey() } });
	return toProject(result.data.data);
}

export async function createProjectApi(
	dto: CreateProjectDTO,
): Promise<Project> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<ProjectPayload>
	>("/projects", dto);
	return toProject(result.data.data);
}

/** Поля со значением undefined в тело не попадают — сервер их не трогает. */
export async function updateProjectApi(
	id: string,
	dto: UpdateProjectDTO,
): Promise<Project> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<ProjectPayload>
	>(`/projects/${id}`, dto, { params: { today: todayDayKey() } });
	return toProject(result.data.data);
}

export async function deleteProjectApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/projects/${id}`);
}
