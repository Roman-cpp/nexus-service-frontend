import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { createNoteApi } from "../api/create-note-api";
import { deleteNoteApi } from "../api/delete-note-api";
import { listNotesApi } from "../api/list-notes-api";
import { shareNoteApi } from "../api/share-note-api";
import { unshareNoteApi } from "../api/unshare-note-api";
import { updateNoteApi } from "../api/update-note-api";
import type { CreateNoteDTO, UpdateNoteDTO } from "../model/note.dto";
import type { Note, NoteList } from "../model/note.type";

// Query Keys — иерархия: сущность → тип → параметры
export const noteKeys = {
	all: ["notes"] as const,
	lists: () => [...noteKeys.all, "list"] as const,
	list: () => [...noteKeys.lists()] as const,
};

/** Стабильная ссылка: страница держит список в зависимостях эффектов. */
const EMPTY_NOTES: Note[] = [];

export interface UpdateNoteParams {
	id: string;
	dto: UpdateNoteDTO;
}

export const useNoteStore = () => {
	const queryClient = useQueryClient();

	const notes = useQuery<NoteList>({
		queryKey: noteKeys.list(),
		queryFn: () => listNotesApi(),
	});

	const setCachedList = (update: (list: NoteList) => NoteList) => {
		const list = queryClient.getQueryData<NoteList>(noteKeys.list());
		if (!list) return;
		queryClient.setQueryData<NoteList>(noteKeys.list(), update(list));
	};

	/** Точечно подменяет одну заметку в кеше списка ответом сервера. */
	const replaceCachedNote = (saved: Note) => {
		setCachedList((list) => ({
			...list,
			data: list.data.map((note) => (note.id === saved.id ? saved : note)),
		}));
	};

	const createNote = useMutation({
		mutationFn: (dto?: CreateNoteDTO) => createNoteApi(dto),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: noteKeys.lists() });
		},
		onError: () => {
			toast({ title: "Не удалось создать заметку", variant: "error" });
		},
	});

	/**
	 * Автосейв: правка сразу кладётся в кеш, а ответ сервера заменяет её целиком —
	 * оттуда берётся updatedAt для подвала редактора. Инвалидации нет намеренно:
	 * при наборе текста она означала бы перезапрос списка на каждую паузу.
	 */
	const updateNote = useMutation({
		mutationFn: ({ id, dto }: UpdateNoteParams) => updateNoteApi(id, dto),
		onMutate: async ({ id, dto }) => {
			await queryClient.cancelQueries({ queryKey: noteKeys.lists() });
			const snapshot = queryClient.getQueryData<NoteList>(noteKeys.list());

			setCachedList((list) => ({
				...list,
				data: list.data.map((note) =>
					note.id === id ? { ...note, ...dto } : note,
				),
			}));

			return { snapshot };
		},
		onSuccess: replaceCachedNote,
		onError: (_error, _variables, context) => {
			if (context?.snapshot) {
				queryClient.setQueryData(noteKeys.list(), context.snapshot);
			}
			toast({ title: "Не удалось сохранить заметку", variant: "error" });
		},
	});

	/**
	 * Инвалидации нет намеренно, как и у автосейва: «Поделиться» жмут прямо во
	 * время работы над заметкой, и перезапрос списка затёр бы содержимое
	 * редактора ответом сервера. Ответ Share содержит заметку целиком, класть
	 * в кеш больше нечего.
	 */
	const shareNote = useMutation({
		mutationFn: (id: string) => shareNoteApi(id),
		onSuccess: replaceCachedNote,
		onError: () => {
			toast({ title: "Не удалось создать ссылку", variant: "error" });
		},
	});

	const unshareNote = useMutation({
		mutationFn: async (id: string) => {
			await unshareNoteApi(id);
			return id;
		},
		onMutate: async (id) => {
			await queryClient.cancelQueries({ queryKey: noteKeys.lists() });
			const snapshot = queryClient.getQueryData<NoteList>(noteKeys.list());

			setCachedList((list) => ({
				...list,
				data: list.data.map((note) =>
					note.id === id ? { ...note, shareToken: null } : note,
				),
			}));

			return { snapshot };
		},
		onSuccess: () => {
			toast({ title: "Доступ по ссылке отозван", variant: "success" });
		},
		onError: (_error, _id, context) => {
			if (context?.snapshot) {
				queryClient.setQueryData(noteKeys.list(), context.snapshot);
			}
			toast({ title: "Не удалось отозвать доступ", variant: "error" });
		},
	});

	const deleteNote = useMutation({
		mutationFn: async (id: string) => {
			await deleteNoteApi(id);
			return id;
		},
		onMutate: async (id) => {
			await queryClient.cancelQueries({ queryKey: noteKeys.lists() });
			const snapshot = queryClient.getQueryData<NoteList>(noteKeys.list());

			setCachedList((list) => ({
				...list,
				data: list.data.filter((note) => note.id !== id),
				pagination: {
					...list.pagination,
					total: Math.max(0, list.pagination.total - 1),
				},
			}));

			return { snapshot };
		},
		onSuccess: () => {
			toast({ title: "Заметка удалена", variant: "success" });
		},
		onError: (_error, _id, context) => {
			if (context?.snapshot) {
				queryClient.setQueryData(noteKeys.list(), context.snapshot);
			}
			toast({ title: "Не удалось удалить заметку", variant: "error" });
		},
		onSettled: () => {
			queryClient.invalidateQueries({ queryKey: noteKeys.lists() });
		},
	});

	return {
		// Данные
		notes: notes.data?.data ?? EMPTY_NOTES,

		// Статусы запросов
		isNotesLoading: notes.isLoading,
		isNotesError: notes.isError,

		// Методы
		createNote: createNote.mutate,
		updateNote: updateNote.mutate,
		deleteNote: deleteNote.mutate,
		shareNote: shareNote.mutate,
		unshareNote: unshareNote.mutate,

		// Статусы мутаций
		isCreatingNote: createNote.isPending,
		isSavingNote: updateNote.isPending,
		isSharingNote: shareNote.isPending,
	};
};
