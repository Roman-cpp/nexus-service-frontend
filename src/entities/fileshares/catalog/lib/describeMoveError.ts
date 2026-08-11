import axios from "axios";

/**
 * Человеческая причина неудачного переноса каталога.
 *
 * Без неё все отказы выглядели одинаково («Не удалось переместить»), а самый
 * частый из них — одноимённый каталог у получателя — требует от пользователя
 * вполне конкретного действия: переименовать перед переносом.
 */
export function describeMoveError(error: unknown): string | undefined {
	if (!axios.isAxiosError(error) || !error.response) return undefined;

	switch (error.response.status) {
		case 409:
			return "В каталоге-получателе уже есть каталог с таким именем.";
		case 404:
			return "Каталог-получатель не найден — возможно, его успели удалить.";
		case 400:
			return "Каталог нельзя перенести внутрь самого себя.";
		default:
			return undefined;
	}
}
