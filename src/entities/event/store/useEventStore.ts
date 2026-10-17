import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { createEventApi } from "../api/create-event-api";
import { deleteEventApi } from "../api/delete-event-api";
import {
	attachEventFileApi,
	detachEventFileApi,
	uploadEventFileApi,
} from "../api/event-files-api";
import { getEventApi } from "../api/get-event-api";
import { type ListEventsParams, listEventsApi } from "../api/list-events-api";
import { updateEventApi } from "../api/update-event-api";
import type { CreateEventDTO, UpdateEventDTO } from "../model/event.dto";
import type { EventDetails, EventFile } from "../model/event.type";

const PAGE_SIZE = 50;

// Query Keys — иерархия: сущность → тип → параметры
export const eventKeys = {
	all: ["events"] as const,
	lists: () => [...eventKeys.all, "list"] as const,
	list: (params: Omit<ListEventsParams, "page" | "limit">) =>
		[...eventKeys.lists(), params] as const,
	ranges: () => [...eventKeys.all, "range"] as const,
	range: (from: string, to: string) =>
		[...eventKeys.ranges(), from, to] as const,
	details: () => [...eventKeys.all, "detail"] as const,
	detail: (id: string) => [...eventKeys.details(), id] as const,
};

/**
 * Лента мероприятий страницами по 50: «Предстоящие» (from=сегодня) или
 * «Прошедшие» (to=вчера, от последнего к раннему).
 */
export function useEventList(params: Omit<ListEventsParams, "page" | "limit">) {
	return useInfiniteQuery({
		queryKey: eventKeys.list(params),
		queryFn: ({ pageParam }) =>
			listEventsApi({ ...params, page: pageParam, limit: PAGE_SIZE }),
		initialPageParam: 1,
		getNextPageParam: (last) =>
			last.pagination.page < last.pagination.totalPages
				? last.pagination.page + 1
				: undefined,
	});
}

/**
 * Мероприятия, пересекающие диапазон дней, — для календаря. Месячная сетка
 * — 42 дня, в один запрос на 200 штук это укладывается с запасом.
 */
export function useEventRange(from: string, to: string) {
	return useQuery({
		queryKey: eventKeys.range(from, to),
		queryFn: async () => (await listEventsApi({ from, to, limit: 200 })).data,
	});
}

export function useEvent(id: string) {
	return useQuery({
		queryKey: eventKeys.detail(id),
		queryFn: () => getEventApi(id),
	});
}

/** Списки и календарь зависят от любых правок — их проще перечитать. */
function invalidateCollections(queryClient: ReturnType<typeof useQueryClient>) {
	queryClient.invalidateQueries({ queryKey: eventKeys.lists() });
	queryClient.invalidateQueries({ queryKey: eventKeys.ranges() });
}

/**
 * Кеш «Диска» мутации не трогают: сущность о нём не знает. Загрузка и
 * удаление с файлами меняют и «Диск» — его сбрасывает вызывающий, которому
 * доступны обе сущности.
 */
export function useEventMutations() {
	const queryClient = useQueryClient();

	const patchDetails = (
		id: string,
		patch: (d: EventDetails) => EventDetails,
	) => {
		const current = queryClient.getQueryData<EventDetails>(
			eventKeys.detail(id),
		);
		if (current) queryClient.setQueryData(eventKeys.detail(id), patch(current));
	};

	const createEvent = useMutation({
		mutationFn: (dto: CreateEventDTO) => createEventApi(dto),
		onSuccess: () => invalidateCollections(queryClient),
		onError: () =>
			toast({ title: "Не удалось создать мероприятие", variant: "error" }),
	});

	/**
	 * Правка формы, статуса или заметки. Ответ сервера кладётся в кеш карточки
	 * (файлы в нём не приходят — они остаются прежними).
	 */
	const updateEvent = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateEventDTO }) =>
			updateEventApi(id, dto),
		onSuccess: (saved) => {
			patchDetails(saved.id, (d) => ({ ...d, ...saved, files: d.files }));
			invalidateCollections(queryClient);
		},
	});

	const deleteEvent = useMutation({
		mutationFn: ({ id, deleteFiles }: { id: string; deleteFiles: boolean }) =>
			deleteEventApi(id, deleteFiles),
		onSuccess: (_, { id }) => {
			queryClient.removeQueries({ queryKey: eventKeys.detail(id) });
			invalidateCollections(queryClient);
		},
		onError: () =>
			toast({ title: "Не удалось удалить мероприятие", variant: "error" }),
	});

	const addFile = (id: string, file: EventFile) => {
		patchDetails(id, (d) =>
			d.files.some((f) => f.id === file.id)
				? d
				: { ...d, files: [...d.files, file], filesCount: d.filesCount + 1 },
		);
		invalidateCollections(queryClient);
	};

	const uploadFile = useMutation({
		mutationFn: ({ id, file }: { id: string; file: File }) =>
			uploadEventFileApi(id, file),
		onSuccess: (file, { id }) => {
			addFile(id, file);
			// catalog_id мероприятия мог только что появиться
			queryClient.invalidateQueries({ queryKey: eventKeys.detail(id) });
		},
	});

	const attachFile = useMutation({
		mutationFn: ({ id, fileId }: { id: string; fileId: string }) =>
			attachEventFileApi(id, fileId),
		onSuccess: (file, { id }) => addFile(id, file),
		onError: () =>
			toast({ title: "Не удалось прикрепить файл", variant: "error" }),
	});

	const detachFile = useMutation({
		mutationFn: ({ id, fileId }: { id: string; fileId: string }) =>
			detachEventFileApi(id, fileId),
		onSuccess: (_, { id, fileId }) => {
			patchDetails(id, (d) => ({
				...d,
				files: d.files.filter((f) => f.id !== fileId),
				filesCount: Math.max(0, d.filesCount - 1),
			}));
			invalidateCollections(queryClient);
		},
		onError: () =>
			toast({ title: "Не удалось открепить файл", variant: "error" }),
	});

	return {
		createEvent,
		updateEvent,
		deleteEvent,
		uploadFile,
		attachFile,
		detachFile,
	};
}
