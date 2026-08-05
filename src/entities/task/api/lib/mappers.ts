import type { Task, TaskCounts } from "../../model/task.type";
import type { TaskCountsPayload, TaskPayload } from "../type/type";

export function toTask(payload: TaskPayload): Task {
	return {
		id: payload.id,
		title: payload.title,
		description: payload.description,
		status: payload.status,
		createdAt: payload.created_at,
		updatedAt: payload.updated_at,
	};
}

export function toTaskCounts(payload: TaskCountsPayload): TaskCounts {
	return {
		total: payload.total,
		todo: payload.todo,
		in_progress: payload.in_progress,
		done: payload.done,
	};
}
