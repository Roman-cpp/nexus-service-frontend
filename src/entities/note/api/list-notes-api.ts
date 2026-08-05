import { axiosClientNexus } from "@/core/http-client";
import type { NoteList } from "../model/note.type";
import { toNote } from "./lib/mappers";
import type { NoteListPayload } from "./type/type";

interface ListNotesParams {
	page?: number;
	limit?: number;
	/** Поиск по заголовку и тексту на сервере; пока фильтруем на клиенте. */
	query?: string;
}

export async function listNotesApi(
	params?: ListNotesParams,
): Promise<NoteList> {
	const result = await axiosClientNexus.get<NoteListPayload>("/notes", {
		params: {
			page: params?.page,
			limit: params?.limit,
			q: params?.query || undefined,
		},
	});

	const raw = result.data;

	return {
		data: raw.data.map(toNote),
		pagination: {
			total: raw.pagination.total,
			page: raw.pagination.page,
			limit: raw.pagination.limit,
			totalPages: raw.pagination.total_pages,
		},
	};
}
