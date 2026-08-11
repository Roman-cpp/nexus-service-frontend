/*
 * Форматы, которые заведомо нечего показывать текстом: архивы, офисные
 * документы (это те же архивы), исполняемые файлы, шрифты, образы дисков,
 * форматы редакторов.
 *
 * Список работает на опережение: сервер такой файл всё равно отвергнет,
 * посмотрев на байты, но открывать ради этого модалку с сообщением об
 * ошибке — хуже, чем сразу отдать файл на скачивание.
 */
const BINARY_EXTENSION =
	/\.(zip|rar|7z|tar|gz|tgz|bz2|xz|zst|iso|dmg|exe|msi|apk|deb|rpm|appimage|dll|so|dylib|bin|o|a|lib|class|jar|war|pyc|wasm|docx?|xlsx?|pptx?|odt|ods|odp|rtf|psd|ai|sketch|fig|xd|blend|ttf|otf|woff2?|eot|db|sqlite3?|mdb|pdb|dat|pak)$/i;

export function isBinaryFile(fileName: string): boolean {
	return BINARY_EXTENSION.test(fileName);
}
