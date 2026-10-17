import { isAxiosError } from "axios";
import type { HttpErrorResponse } from "../model";

/**
 * Ошибки полей из ответа VALIDATION_ERROR: { имя_поля: сообщение }. Имена —
 * как ушли на бэкенд (snake_case). Не ошибка валидации — пустой объект:
 * форма покажет общее сообщение.
 */
export function fieldViolations(error: unknown): Record<string, string> {
	if (!isAxiosError<HttpErrorResponse>(error)) return {};
	const violations = error.response?.data?.error?.violations ?? [];

	const out: Record<string, string> = {};
	for (const v of violations) {
		// первое сообщение на поле — остальные форма всё равно не покажет
		if (v.field && !(v.field in out)) out[v.field] = v.message;
	}
	return out;
}
