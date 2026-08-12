/**
 * Тип по расширению для файлов, которые создаются прямо в приложении.
 *
 * Список короткий намеренно: заявленный тип нужен лишь как подсказка, показ
 * решает бэкенд по самим байтам. Незнакомое расширение уедет как text/plain —
 * содержимое всё равно текст, раз его набрали в поле ввода.
 */
const TYPE_BY_EXTENSION: Record<string, string> = {
	md: "text/markdown",
	markdown: "text/markdown",
	json: "application/json",
	csv: "text/csv",
	html: "text/html",
	css: "text/css",
	js: "text/javascript",
	ts: "text/typescript",
	xml: "text/xml",
	yml: "text/yaml",
	yaml: "text/yaml",
};

const DEFAULT_TYPE = "text/plain";

export function guessTextContentType(fileName: string): string {
	const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
	return TYPE_BY_EXTENSION[extension] ?? DEFAULT_TYPE;
}

/**
 * Собирает File из набранного текста — тот же объект, что даёт выбор файла с
 * диска, поэтому уходит существующим `uploadFileshareApi` без изменений в нём.
 *
 * Конструктор File кодирует строку в UTF-8, и это то, что нужно: бэкенд умеет
 * читать и windows-1251, но создаём мы всегда в UTF-8.
 *
 * Пустой текст даёт файл нулевого размера — он разрешён (бэкенд принимает
 * Size == 0), чтобы можно было создать заготовку и наполнить её позже.
 */
export function createTextFile(fileName: string, text: string): File {
	const type = guessTextContentType(fileName);
	return new File([text], fileName, { type });
}
