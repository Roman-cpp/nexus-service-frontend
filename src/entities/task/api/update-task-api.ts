import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { UpdateTaskDTO } from "../model/task.dto";
import type { Task } from "../model/task.type";
import { toTask } from "./lib/mappers";
import type { TaskPayload } from "./type/type";

/**
 * PATCH, а не PUT: со страницы прилетает либо одна смена статуса, либо все три
 * поля из инлайн-правки. Поля со значением undefined в тело не попадают —
 * сервер такие не трогает.
 */
export async function updateTaskApi(
	id: string,
	dto: UpdateTaskDTO,
): Promise<Task> {
	const result = await axiosClientNexus.patch<HttpSuccessResponse<TaskPayload>>(
		`/tasks/${id}`,
		{
			title: dto.title,
			description: dto.description,
			status: dto.status,
		},
	);

	return toTask(result.data.data);
}
