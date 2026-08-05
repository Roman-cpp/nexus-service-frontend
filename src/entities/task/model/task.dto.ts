import type { TaskStatus } from "./task.type";

export interface CreateTaskDTO {
	title: string;
	description?: string;
	status?: TaskStatus;
}

/**
 * Частичное обновление: непереданное поле не меняется, переданное
 * перезаписывается целиком — пустая строка в description очищает описание.
 */
export interface UpdateTaskDTO {
	title?: string;
	description?: string;
	status?: TaskStatus;
}
