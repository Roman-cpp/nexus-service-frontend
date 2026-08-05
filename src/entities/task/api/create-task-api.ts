import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { CreateTaskDTO } from "../model/task.dto";
import type { Task } from "../model/task.type";
import { toTask } from "./lib/mappers";
import type { TaskPayload } from "./type/type";

export async function createTaskApi(dto: CreateTaskDTO): Promise<Task> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<TaskPayload>>(
		"/tasks",
		{
			title: dto.title,
			description: dto.description,
			status: dto.status,
		},
	);

	return toTask(result.data.data);
}
