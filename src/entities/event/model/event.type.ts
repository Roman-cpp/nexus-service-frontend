export type EventStatus = "planned" | "going" | "attended" | "cancelled";

/** Файл «Диска», прикреплённый к мероприятию. */
export interface EventFile {
	id: string;
	fileName: string;
	size: number;
	contentType: string;
	/** Токен для превью и скачивания — как у файлов «Диска». */
	token: string;
	createdAt: string;
}

/**
 * Мероприятие. Даты и время — «по часам на стене», строками: startsOn/endsOn
 * в YYYY-MM-DD, startTime/endTime в HH:MM. startTime null — на весь день.
 * В Date их не переводим: иначе мероприятие уехало бы на соседний день у
 * пользователя в другом поясе.
 */
export interface EventItem {
	id: string;
	title: string;
	startsOn: string;
	endsOn: string;
	startTime: string | null;
	endTime: string | null;
	timeZone: string;
	place: string;
	placeUrl: string;
	status: EventStatus;
	/** За сколько минут до начала напомнить, по возрастанию. */
	reminders: number[];
	/** Папка мероприятия в «Диске»; null, пока ничего не загружали. */
	catalogId: string | null;
	filesCount: number;
	createdAt: string;
	updatedAt: string;
}

/** Мероприятие целиком — с заметкой и файлами. В списках их нет. */
export interface EventDetails extends EventItem {
	note: string;
	files: EventFile[];
}

export interface EventPage {
	data: EventItem[];
	pagination: {
		total: number;
		page: number;
		limit: number;
		totalPages: number;
	};
}
