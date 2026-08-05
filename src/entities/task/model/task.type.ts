export type TaskStatus = "todo" | "in_progress" | "done";

export interface Task {
	id: string;
	title: string;
	description: string;
	status: TaskStatus;
	createdAt: string;
	updatedAt: string;
}

/**
 * Счётчики по всем задачам пользователя. Приходят вместе со списком и не
 * зависят ни от фильтра, ни от страницы: чипы показывают все статусы сразу,
 * посчитать их из отфильтрованной страницы невозможно.
 *
 * Ключи совпадают со значениями TaskStatus, поэтому `counts[status]`
 * читается напрямую.
 */
export type TaskCounts = Record<TaskStatus, number> & { total: number };

export interface TaskPagination {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

export interface TaskList {
	data: Task[];
	pagination: TaskPagination;
	counts: TaskCounts;
}
