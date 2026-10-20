/**
 * Одна вики пользователя: своё дерево страниц и свой архив — в Obsidian ей
 * соответствует отдельное хранилище.
 */
export interface Wiki {
	id: string;
	name: string;
	description: string;
	pagesCount: number;
	createdAt: string;
	updatedAt: string;
}

/** Файл архива, который не стал страницей, и почему. */
export interface WikiImportSkipped {
	path: string;
	reason: string;
}

/** Что получилось из загруженного архива. */
export interface WikiImportResult {
	wikis: Wiki[];
	pagesCount: number;
	/** Первые сто пропущенных; всего — skippedCount. */
	skipped: WikiImportSkipped[];
	skippedCount: number;
	/** Сколько названий поправлено под правила вики. */
	renamedCount: number;
}

/**
 * Страница в дереве: всё, кроме текста. Дерево грузится целиком — для
 * навигации, хлебных крошек и соседних страниц.
 */
export interface WikiNode {
	id: string;
	/** null — страница в корне. Папок нет: вложенные бывают у любой. */
	parentId: string | null;
	title: string;
	/** Порядок среди соседей; при равных — по названию. */
	position: number;
	updatedAt: string;
}

/** Страница целиком. Текст — в синтаксисе Obsidian, как есть. */
export interface WikiPage extends WikiNode {
	wikiId: string;
	content: string;
	/**
	 * Растёт при каждой правке названия или текста. Правка обязана прислать
	 * версию, которую открыли, — иначе сервер ответит VERSION_CONFLICT.
	 */
	version: number;
	createdAt: string;
}
