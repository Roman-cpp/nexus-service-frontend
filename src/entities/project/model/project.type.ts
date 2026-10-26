/** Статус задачи проекта — тот же набор, что у общих задач. */
export type ProjectTaskStatus = "todo" | "in_progress" | "done";

/** Архив — тоже статус: в общем списке архивных нет, но ничего не удалено. */
export type ProjectStatus = "active" | "paused" | "done" | "archived";

export type ProjectColor =
	| "gray"
	| "blue"
	| "green"
	| "yellow"
	| "orange"
	| "red"
	| "purple";

export type ProjectTaskPriority = "low" | "normal" | "high";

/** Счётчики считает сервер; overdue — срок раньше сегодня и не выполнена. */
export interface ProjectTaskCounts {
	total: number;
	done: number;
	overdue: number;
}

export interface Project {
	id: string;
	name: string;
	description: string;
	status: ProjectStatus;
	color: ProjectColor;
	tasks: ProjectTaskCounts;
	createdAt: string;
	updatedAt: string;
}

/** Проект в списке: вместо описания — его начало для выдержки. */
export interface ProjectSummary {
	id: string;
	name: string;
	summary: string;
	status: ProjectStatus;
	color: ProjectColor;
	tasks: ProjectTaskCounts;
	createdAt: string;
	updatedAt: string;
}

export interface ProjectTopic {
	id: string;
	projectId: string;
	name: string;
	position: number;
}

/** Задача проекта целиком — для её страницы. topicId null — «Без темы». */
export interface ProjectTask {
	id: string;
	projectId: string;
	topicId: string | null;
	title: string;
	description: string;
	status: ProjectTaskStatus;
	priority: ProjectTaskPriority;
	/** YYYY-MM-DD или null — без срока */
	dueOn: string | null;
	position: number;
	completedAt: string | null;
	createdAt: string;
	updatedAt: string;
}

/** Задача в списке проекта: без описания, только признак, что оно есть. */
export type ProjectTaskItem = Omit<ProjectTask, "description" | "projectId"> & {
	hasDescription: boolean;
};
