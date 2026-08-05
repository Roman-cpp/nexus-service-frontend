import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "@/core/toast";
import { deleteCalendarNoteApi } from "../api/delete-calendar-note-api";
import { listCalendarNotesApi } from "../api/list-calendar-notes-api";
import { saveCalendarNoteApi } from "../api/save-calendar-note-api";
import type {
	CalendarNote,
	CalendarRange,
	SaveCalendarNoteDTO,
} from "../model/calendar-note.type";

// Query Keys — иерархия: сущность → тип → параметры
export const calendarNoteKeys = {
	all: ["calendar", "notes"] as const,
	lists: () => [...calendarNoteKeys.all, "list"] as const,
	range: (range: CalendarRange) =>
		[...calendarNoteKeys.lists(), range] as const,
};

const EMPTY_NOTES: CalendarNote[] = [];

export const useCalendarStore = (range: CalendarRange) => {
	const queryClient = useQueryClient();
	const rangeKey = calendarNoteKeys.range(range);

	const notes = useQuery<CalendarNote[]>({
		queryKey: rangeKey,
		queryFn: () => listCalendarNotesApi(range),
	});

	/**
	 * Замечания текущего диапазона в виде Record<дата, текст> — страница
	 * адресует день ключом, а не ищет по массиву.
	 */
	const notesByDate = useMemo(() => {
		const map: Record<string, string> = {};
		for (const note of notes.data ?? EMPTY_NOTES) map[note.date] = note.text;
		return map;
	}, [notes.data]);

	const invalidateRanges = () =>
		queryClient.invalidateQueries({ queryKey: calendarNoteKeys.lists() });

	/**
	 * Оптимистично правит только видимый диапазон: остальные месяцы лежат в кеше
	 * под своими ключами и обновятся инвалидацией.
	 */
	const patchVisibleRange = (
		update: (notes: CalendarNote[]) => CalendarNote[],
	) => {
		const cached = queryClient.getQueryData<CalendarNote[]>(rangeKey);
		if (!cached) return;
		queryClient.setQueryData<CalendarNote[]>(rangeKey, update(cached));
	};

	const saveNote = useMutation({
		mutationFn: (dto: SaveCalendarNoteDTO) => saveCalendarNoteApi(dto),
		onSuccess: () => {
			toast({ title: "Замечание сохранено", variant: "success" });
			invalidateRanges();
		},
		onError: () => {
			toast({ title: "Не удалось сохранить замечание", variant: "error" });
		},
	});

	const deleteNote = useMutation({
		mutationFn: async (date: string) => {
			await deleteCalendarNoteApi(date);
			return date;
		},
		onMutate: async (date) => {
			await queryClient.cancelQueries({ queryKey: calendarNoteKeys.lists() });
			const snapshot = queryClient.getQueryData<CalendarNote[]>(rangeKey);

			patchVisibleRange((cached) => cached.filter((n) => n.date !== date));

			return { snapshot };
		},
		onSuccess: () => {
			toast({ title: "Замечание удалено", variant: "success" });
		},
		onError: (_error, _date, context) => {
			if (context?.snapshot) {
				queryClient.setQueryData(rangeKey, context.snapshot);
			}
			toast({ title: "Не удалось удалить замечание", variant: "error" });
		},
		onSettled: invalidateRanges,
	});

	return {
		// Данные
		notesByDate,

		// Статусы запросов
		isNotesLoading: notes.isLoading,
		isNotesError: notes.isError,

		// Методы
		saveNote: saveNote.mutate,
		deleteNote: deleteNote.mutate,

		// Статусы мутаций
		isSavingNote: saveNote.isPending,
	};
};
