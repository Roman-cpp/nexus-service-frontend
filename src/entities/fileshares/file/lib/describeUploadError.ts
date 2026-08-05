import axios from "axios";

/**
 * Человеческая причина неудачной загрузки.
 *
 * Без неё все отказы выглядели одинаково («Ошибка загрузки»), и понять,
 * что файл просто не уложился в лимит или что оборвалась связь, было нельзя.
 */
export function describeUploadError(error: unknown): string {
	if (axios.isAxiosError(error)) {
		// ECONNABORTED — сработал таймаут запроса, ERR_NETWORK — оборвалась связь
		if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
			return "Загрузка не уложилась в отведённое время. Попробуйте по Wi-Fi или файл поменьше.";
		}
		if (error.code === "ERR_NETWORK" || !error.response) {
			return "Связь с сервером оборвалась. Проверьте соединение и попробуйте ещё раз.";
		}
		if (error.response.status === 413) {
			return "Файл больше допустимого размера — до 100 МБ.";
		}
		if (error.response.status === 401) {
			return "Сессия истекла. Обновите страницу и войдите заново.";
		}
	}

	// сюда попадают отказы клиентской проверки: их текст уже написан для человека
	if (error instanceof Error && error.message) return error.message;

	return "Попробуйте ещё раз.";
}
