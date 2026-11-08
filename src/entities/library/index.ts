export {
	fetchBookPdfRangeApi,
	saveProgressOnLeave,
	uploadBookPdfApi,
} from "./api/books-api";
export { formatDay, todayDayKey } from "./lib/days";
export {
	formatAuthors,
	formatBytes,
	readingPercent,
	urlHost,
} from "./lib/format";
export { bookCoverUrl, bookFileUrl } from "./lib/urls";
export type {
	BookListFilter,
	BookSort,
	CreateBookDTO,
	ShelfDTO,
	UpdateBookDTO,
} from "./model/library.dto";
export {
	BOOK_AUTHOR_MAX,
	BOOK_AUTHORS_MAX,
	BOOK_DESCRIPTION_MAX,
	BOOK_NOTE_MAX,
	BOOK_PDF_MAX_BYTES,
	BOOK_SORT_LABEL,
	BOOK_STATUS_LABEL,
	BOOK_STATUSES,
	BOOK_TITLE_MAX,
	BOOK_URL_MAX,
	PAGE_MARK_LABEL_MAX,
	SHELF_COLOR_LABEL,
	SHELF_COLOR_VALUE,
	SHELF_COLORS,
	SHELF_NAME_MAX,
} from "./model/library.labels";
export type {
	Book,
	BookFileInfo,
	BookStatus,
	BookSummary,
	LibraryUsage,
	PageMark,
	Shelf,
	ShelfColor,
} from "./model/library.type";
export {
	libraryKeys,
	useBook,
	useBookMutations,
	useBooks,
	useLibraryUsage,
	usePageMarkMutations,
	usePageMarks,
	useSaveProgress,
	useShelfMutations,
	useShelves,
	useStoreBook,
} from "./store/useLibrary";
export { BookCover } from "./ui/BookCover";
