import { useQuery } from "@tanstack/react-query";
import { getPublicNoteApi } from "../api/get-public-note-api";
import type { PublicNote } from "../model/note.type";

export const publicNoteKeys = {
	all: ["public-notes"] as const,
	detail: (token: string) => [...publicNoteKeys.all, token] as const,
};

/**
 * Заметка по публичной ссылке. Отдельный хук, а не ветка useNoteStore:
 * тот заводит запрос списка приватных заметок, а на публичной странице
 * получатель может быть вовсе без аккаунта — такой запрос уходил бы в 401
 * на каждом открытии ссылки.
 */
export const usePublicNote = (token: string) => {
	const note = useQuery<PublicNote>({
		queryKey: publicNoteKeys.detail(token),
		queryFn: () => getPublicNoteApi(token),
		// 404 у отозванной или несуществующей ссылки ретраить нечего,
		// а на публичном эндпоинте стоит лимит по IP — повторы его жгут
		retry: false,
	});

	return {
		note: note.data ?? null,
		isLoading: note.isLoading,
		isError: note.isError,
	};
};
