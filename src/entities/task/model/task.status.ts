import type { TaskStatus } from "./task.type";

/** Подписи статусов — единственное место, где они переводятся на русский. */
export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
	todo: "К выполнению",
	in_progress: "В работе",
	done: "Готово",
};

/** Порядок вариантов в селектах и фильтрах: от невыполненного к готовому. */
export const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
	{ value: "todo", label: TASK_STATUS_LABEL.todo },
	{ value: "in_progress", label: TASK_STATUS_LABEL.in_progress },
	{ value: "done", label: TASK_STATUS_LABEL.done },
];
