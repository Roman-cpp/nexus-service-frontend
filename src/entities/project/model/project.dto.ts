import type {
	ProjectColor,
	ProjectStatus,
	ProjectTaskPriority,
	ProjectTaskStatus,
} from "./project.type";

export interface CreateProjectDTO {
	name: string;
	description?: string;
	status?: ProjectStatus;
	color?: ProjectColor;
}

/** Частичная правка: непереданное поле не меняется. */
export type UpdateProjectDTO = Partial<CreateProjectDTO>;

export interface CreateProjectTaskDTO {
	title: string;
	description?: string;
	topicId?: string | null;
	status?: ProjectTaskStatus;
	priority?: ProjectTaskPriority;
	dueOn?: string | null;
}

/**
 * Частичная правка задачи. null у topicId и dueOn — очистить («Без темы»,
 * без срока), undefined — не трогать. projectId — перенос в другой проект.
 */
export interface UpdateProjectTaskDTO {
	title?: string;
	description?: string;
	topicId?: string | null;
	status?: ProjectTaskStatus;
	priority?: ProjectTaskPriority;
	dueOn?: string | null;
	projectId?: string;
}

/** Новое место: тема (null — «Без темы») и сосед, после которого встать. */
export interface MoveProjectTaskDTO {
	topicId: string | null;
	afterId: string | null;
}
