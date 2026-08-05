import { axiosClientNexus } from "@/core/http-client";
import type { TaskList, TaskStatus } from "../model/task.type";
import { toTask, toTaskCounts } from "./lib/mappers";
import type { TaskListPayload } from "./type/type";

interface ListTasksParams {
	/** null — без фильтра по статусу */
	status?: TaskStatus | null;
	page?: number;
	limit?: number;
}

export async function listTasksApi(
	params?: ListTasksParams,
): Promise<TaskList> {
	const result = await axiosClientNexus.get<TaskListPayload>("/tasks", {
		params: {
			status: params?.status ?? undefined,
			page: params?.page,
			limit: params?.limit,
		},
	});

	const raw = result.data;

	return {
		data: raw.data.map(toTask),
		pagination: {
			total: raw.pagination.total,
			page: raw.pagination.page,
			limit: raw.pagination.limit,
			totalPages: raw.pagination.total_pages,
		},
		counts: toTaskCounts(raw.counts),
	};
}
