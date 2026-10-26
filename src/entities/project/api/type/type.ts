import type {
	ProjectColor,
	ProjectStatus,
	ProjectTaskCounts,
	ProjectTaskPriority,
	ProjectTaskStatus,
} from "../../model/project.type";

export interface ProjectPayload {
	id: string;
	name: string;
	description: string;
	status: ProjectStatus;
	color: ProjectColor;
	tasks: ProjectTaskCounts;
	created_at: string;
	updated_at: string;
}

export interface ProjectSummaryPayload
	extends Omit<ProjectPayload, "description"> {
	summary: string;
}

export interface ProjectTopicPayload {
	id: string;
	project_id: string;
	name: string;
	position: number;
}

export interface ProjectTaskPayload {
	id: string;
	project_id: string;
	topic_id: string | null;
	title: string;
	description: string;
	status: ProjectTaskStatus;
	priority: ProjectTaskPriority;
	due_on: string | null;
	position: number;
	completed_at: string | null;
	created_at: string;
	updated_at: string;
}

export interface ProjectTaskItemPayload
	extends Omit<ProjectTaskPayload, "description" | "project_id"> {
	has_description: boolean;
}
