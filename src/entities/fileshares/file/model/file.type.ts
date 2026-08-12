export interface FileShare {
	id: string;
	fileName: string;
	size: number;
	contentType: string;
	token: string;
	catalogId: string | null;
	expiresAt: string | null;
	maxDownloads: number | null;
	downloads: number;
	createdAt: string;
}

export interface FileShareListItem {
	id: string;
	fileName: string;
	size: number;
	contentType: string;
	token: string;
	catalogId: string | null;
	downloads: number;
	createdAt: string;
}

export interface FileSharePagination {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

export interface FileShareList {
	data: FileShareListItem[];
	pagination: FileSharePagination;
}

export interface UpdateFileShareDTO {
	/** Не задано — имя не меняется */
	fileName?: string;
	/** Не задано — каталог не меняется, null — перенос в корень хранилища */
	catalogId?: string | null;
}

export interface UploadFileShareDTO {
	file: File;
	catalogId?: string | null;
	expiresAt?: string;
	maxDownloads?: number;
	/**
	 * Разрешить пустой файл. Ставит только создание текстового файла: там
	 * нулевой размер — заготовка, а не признак недоступного файла из облака.
	 */
	allowEmpty?: boolean;
}

export interface UpdateFileShareContentDTO {
	id: string;
	/** Нужно для выбора Content-Type по расширению. */
	fileName: string;
	/** Токен файла — по нему сбрасывается кеш прочитанного текста. */
	token: string;
	text: string;
}
