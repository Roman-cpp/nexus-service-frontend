/**
 * Настройки читалки, общие для всех книг: тёмные страницы. Хранятся в
 * localStorage — это удобство одного устройства, а не данные книги.
 */
const DARK_PAGES_KEY = "library.reader.darkPages";

export function loadDarkPages(): boolean {
	try {
		return localStorage.getItem(DARK_PAGES_KEY) === "1";
	} catch {
		return false;
	}
}

export function saveDarkPages(on: boolean): void {
	try {
		localStorage.setItem(DARK_PAGES_KEY, on ? "1" : "0");
	} catch {
		// приватный режим — настройка проживёт до перезагрузки
	}
}
