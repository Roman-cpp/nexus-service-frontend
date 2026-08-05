/** Оба поля опциональны: пустая заметка — штатный сценарий. */
export interface CreateNoteDTO {
	title?: string;
	content?: string;
}

/**
 * Частичное обновление: непереданное поле не меняется, переданное
 * перезаписывается целиком — пустая строка в title очищает заголовок.
 */
export interface UpdateNoteDTO {
	title?: string;
	content?: string;
}
