import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	createBookApi,
	deleteBookApi,
	deleteBookCoverApi,
	deleteBookPdfApi,
	getBookApi,
	getLibraryUsageApi,
	listBooksApi,
	saveProgressApi,
	updateBookApi,
	uploadBookCoverApi,
} from "../api/books-api";
import {
	createPageMarkApi,
	deletePageMarkApi,
	listPageMarksApi,
	updatePageMarkApi,
} from "../api/marks-api";
import {
	createShelfApi,
	deleteShelfApi,
	listShelvesApi,
	updateShelfApi,
} from "../api/shelves-api";
import type {
	BookListFilter,
	ShelfDTO,
	UpdateBookDTO,
} from "../model/library.dto";
import type { Book } from "../model/library.type";

// Query Keys — иерархия: сущность → тип → параметры
export const libraryKeys = {
	all: ["library"] as const,
	lists: () => [...libraryKeys.all, "list"] as const,
	list: (filter: BookListFilter) => [...libraryKeys.lists(), filter] as const,
	detail: (id: string) => [...libraryKeys.all, "detail", id] as const,
	marks: (id: string) => [...libraryKeys.all, "marks", id] as const,
	shelves: () => [...libraryKeys.all, "shelves"] as const,
	usage: () => [...libraryKeys.all, "usage"] as const,
};

export function useBooks(filter: BookListFilter) {
	return useQuery({
		queryKey: libraryKeys.list(filter),
		queryFn: () => listBooksApi(filter),
		// поиск печатается по букве: старый список остаётся до нового ответа
		placeholderData: (prev) => prev,
	});
}

/** Пустой id — запрос не идёт. */
export function useBook(id: string) {
	return useQuery({
		queryKey: libraryKeys.detail(id),
		queryFn: () => getBookApi(id),
		enabled: id !== "",
	});
}

export function useShelves() {
	return useQuery({ queryKey: libraryKeys.shelves(), queryFn: listShelvesApi });
}

export function useLibraryUsage() {
	return useQuery({
		queryKey: libraryKeys.usage(),
		queryFn: getLibraryUsageApi,
	});
}

export function usePageMarks(bookId: string) {
	return useQuery({
		queryKey: libraryKeys.marks(bookId),
		queryFn: () => listPageMarksApi(bookId),
		enabled: bookId !== "",
	});
}

/**
 * Кладёт свежую книгу в кеш страницы и перечитывает списки: статус или
 * полка могли увести её из отфильтрованного списка, а у полок — счётчики.
 */
export function useStoreBook() {
	const queryClient = useQueryClient();
	return (book: Book, { files = false } = {}) => {
		queryClient.setQueryData(libraryKeys.detail(book.id), book);
		queryClient.invalidateQueries({ queryKey: libraryKeys.lists() });
		queryClient.invalidateQueries({ queryKey: libraryKeys.shelves() });
		if (files) {
			queryClient.invalidateQueries({ queryKey: libraryKeys.usage() });
			queryClient.invalidateQueries({ queryKey: libraryKeys.marks(book.id) });
		}
	};
}

export function useBookMutations() {
	const queryClient = useQueryClient();
	const storeBook = useStoreBook();

	const createBook = useMutation({
		mutationFn: createBookApi,
		onSuccess: (book) => storeBook(book),
	});

	const updateBook = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateBookDTO }) =>
			updateBookApi(id, dto),
		onSuccess: (book) => storeBook(book),
	});

	const deleteBook = useMutation({
		mutationFn: (id: string) => deleteBookApi(id),
		onSuccess: (_data, id) => {
			queryClient.removeQueries({ queryKey: libraryKeys.detail(id) });
			queryClient.removeQueries({ queryKey: libraryKeys.marks(id) });
			queryClient.invalidateQueries({ queryKey: libraryKeys.lists() });
			queryClient.invalidateQueries({ queryKey: libraryKeys.shelves() });
			queryClient.invalidateQueries({ queryKey: libraryKeys.usage() });
		},
	});

	const deletePdf = useMutation({
		mutationFn: (id: string) => deleteBookPdfApi(id),
		onSuccess: (book) => storeBook(book, { files: true }),
	});

	const uploadCover = useMutation({
		mutationFn: ({ id, cover }: { id: string; cover: Blob }) =>
			uploadBookCoverApi(id, cover),
		onSuccess: (book) => storeBook(book, { files: true }),
	});

	const deleteCover = useMutation({
		mutationFn: (id: string) => deleteBookCoverApi(id),
		onSuccess: (book) => storeBook(book, { files: true }),
	});

	return {
		createBook,
		updateBook,
		deleteBook,
		deletePdf,
		uploadCover,
		deleteCover,
	};
}

/**
 * Прогресс из читалки. Списки не перечитываются на каждую страницу —
 * только кеш самой книги; «Продолжить чтение» обновится при возврате.
 */
export function useSaveProgress(bookId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (page: number) => saveProgressApi(bookId, page),
		onSuccess: (book) => {
			queryClient.setQueryData(libraryKeys.detail(book.id), book);
			queryClient.invalidateQueries({
				queryKey: libraryKeys.lists(),
				refetchType: "none",
			});
		},
	});
}

export function useShelfMutations() {
	const queryClient = useQueryClient();
	const invalidate = () =>
		queryClient.invalidateQueries({ queryKey: libraryKeys.all });

	const createShelf = useMutation({
		mutationFn: (dto: ShelfDTO) => createShelfApi(dto),
		onSuccess: invalidate,
	});
	const updateShelf = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: ShelfDTO }) =>
			updateShelfApi(id, dto),
		onSuccess: invalidate,
	});
	const deleteShelf = useMutation({
		mutationFn: (id: string) => deleteShelfApi(id),
		onSuccess: invalidate,
	});

	return { createShelf, updateShelf, deleteShelf };
}

export function usePageMarkMutations(bookId: string) {
	const queryClient = useQueryClient();
	const invalidate = () =>
		queryClient.invalidateQueries({ queryKey: libraryKeys.marks(bookId) });

	const createMark = useMutation({
		mutationFn: ({ page, label }: { page: number; label: string }) =>
			createPageMarkApi(bookId, page, label),
		onSuccess: invalidate,
	});
	const updateMark = useMutation({
		mutationFn: ({ id, label }: { id: string; label: string }) =>
			updatePageMarkApi(bookId, id, label),
		onSuccess: invalidate,
	});
	const deleteMark = useMutation({
		mutationFn: (id: string) => deletePageMarkApi(bookId, id),
		onSuccess: invalidate,
	});

	return { createMark, updateMark, deleteMark };
}
