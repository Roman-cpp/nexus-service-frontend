import { isQuotaExceeded, isTooLarge } from "@/entities/wiki";
import { fieldViolations } from "@/shared/lib";

/** Почему картинка не загрузилась — для тоста. */
export function uploadErrorText(error: unknown): string {
	if (isQuotaExceeded(error)) {
		return "Место для картинок вики закончилось — удалите ненужные";
	}
	if (isTooLarge(error)) return "Картинка больше 10 МБ";
	if (error instanceof Error && !("isAxiosError" in error)) {
		// отказ редактора до запроса: не тот тип или размер
		return error.message;
	}
	return fieldViolations(error).file ?? "Не удалось загрузить картинку";
}
