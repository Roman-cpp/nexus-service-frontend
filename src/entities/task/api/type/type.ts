import type { TaskStatus } from "../../model/task.type";

export interface TaskPayload {
	id: string;
	title: string;
	description: string;
	status: TaskStatus;
	created_at: string;
	updated_at: string;
}

export interface TaskCountsPayload {
	total: number;
	todo: number;
	in_progress: number;
	done: number;
}

export interface TaskListPayload {
	data: TaskPayload[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		total_pages: number;
	};
	counts: TaskCountsPayload;
}
