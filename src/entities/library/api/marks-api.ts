import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { PageMark } from "../model/library.type";
import { toPageMark } from "./lib/mappers";
import type { PageMarkPayload } from "./type/type";

export async function listPageMarksApi(bookId: string): Promise<PageMark[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<PageMarkPayload[]>
	>(`/library/books/${bookId}/marks`);
	return result.data.data.map(toPageMark);
}

export async function createPageMarkApi(
	bookId: string,
	page: number,
	label: string,
): Promise<PageMark> {
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<PageMarkPayload>
	>(`/library/books/${bookId}/marks`, { page, label });
	return toPageMark(result.data.data);
}

export async function updatePageMarkApi(
	bookId: string,
	id: string,
	label: string,
): Promise<PageMark> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<PageMarkPayload>
	>(`/library/books/${bookId}/marks/${id}`, { label });
	return toPageMark(result.data.data);
}

export async function deletePageMarkApi(
	bookId: string,
	id: string,
): Promise<void> {
	await axiosClientNexus.delete(`/library/books/${bookId}/marks/${id}`);
}
