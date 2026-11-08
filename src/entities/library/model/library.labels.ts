import type { BookSort } from "./library.dto";
import type { BookStatus, ShelfColor } from "./library.type";

/** Подписи — единственное место, где статусы переводятся на русский. */
export const BOOK_STATUS_LABEL: Record<BookStatus, string> = {
	want: "Хочу прочитать",
	reading: "Читаю",
	done: "Прочитано",
	dropped: "Брошено",
};

/** Порядок статусов в переключателе и во вкладках списка. */
export const BOOK_STATUSES: BookStatus[] = [
	"reading",
	"want",
	"done",
	"dropped",
];

export const BOOK_SORT_LABEL: Record<BookSort, string> = {
	updated: "Недавно изменённые",
	last_read: "Недавно читали",
	added: "Недавно добавленные",
	title: "По названию",
};

export const SHELF_COLOR_LABEL: Record<ShelfColor, string> = {
	gray: "Серый",
	blue: "Синий",
	green: "Зелёный",
	yellow: "Жёлтый",
	orange: "Оранжевый",
	red: "Красный",
	purple: "Фиолетовый",
};

/** Та же палитра, что у проектов: читается и на светлой, и на тёмной теме. */
export const SHELF_COLOR_VALUE: Record<ShelfColor, string> = {
	gray: "#8a8f98",
	blue: "#3b82f6",
	green: "#22a06b",
	yellow: "#e2b203",
	orange: "#f07c2a",
	red: "#e5484d",
	purple: "#8e5cd9",
};

export const SHELF_COLORS = Object.keys(SHELF_COLOR_VALUE) as ShelfColor[];

/** Как CHECK в миграции 000010 и правила DTO на сервере. */
export const BOOK_TITLE_MAX = 300;
export const BOOK_AUTHORS_MAX = 20;
export const BOOK_AUTHOR_MAX = 200;
export const BOOK_DESCRIPTION_MAX = 5000;
export const BOOK_URL_MAX = 2000;
export const BOOK_NOTE_MAX = 100_000;
export const SHELF_NAME_MAX = 100;
export const PAGE_MARK_LABEL_MAX = 200;
/** Один PDF — лимит gateway и сервера. */
export const BOOK_PDF_MAX_BYTES = 100 * 1024 * 1024;
