import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Task } from "../model/task.type";
import { toTask } from "./lib/mappers";
import type { TaskPayload } from "./type/type";

export async function getTaskApi(id: string): Promise<Task> {
	const result = await axiosClientNexus.get<HttpSuccessResponse<TaskPayload>>(
		`/tasks/${id}`,
	);

	return toTask(result.data.data);
}
