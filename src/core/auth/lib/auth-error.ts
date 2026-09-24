import { isAxiosError } from "axios";

/**
 * Коды ошибок auth-service. Совпадают с errorCatalog на бэкенде
 * (internal/handler/http.go) — интерфейс ветвится по ним, а не по тексту
 * сообщения, который может измениться в любой момент.
 */
export type AuthErrorCode =
	| "email_taken"
	| "invalid_credentials"
	| "email_not_verified"
	| "email_already_verified"
	| "invalid_code"
	| "code_expired"
	| "too_many_attempts"
	| "resend_too_soon"
	| "invalid_token"
	| "two_factor_state"
	| "password_unchanged"
	| "password_change_required"
	| "password_not_temporary"
	| "forbidden"
	| "mail_delivery_failed"
	| "validation_failed"
	| "bad_request"
	| "not_found"
	| "unknown";

interface AuthErrorBody {
	code?: string;
	message?: string;
}

// auth-service отдаёт ошибку плоским объектом {code, message} — без обёртки
// error/meta, которую используют другие сервисы.
function errorBody(error: unknown): AuthErrorBody | null {
	if (!isAxiosError(error)) return null;

	const data = error.response?.data as AuthErrorBody | undefined;
	if (!data || typeof data !== "object") return null;

	return data;
}

export function authErrorCode(error: unknown): AuthErrorCode {
	return (errorBody(error)?.code as AuthErrorCode) ?? "unknown";
}

export function authErrorMessage(error: unknown, fallback: string): string {
	return errorBody(error)?.message ?? fallback;
}

// Тексты для кодов, общих всем сценариям подтверждения. Держать их рядом
// с разбором ошибки, а не в компонентах: одни и те же коды показывают
// и экран входа, и настройки профиля.
const CODE_MESSAGES: Partial<Record<AuthErrorCode, string>> = {
	invalid_code: "Неверный код. Проверьте письмо и попробуйте ещё раз.",
	code_expired: "Срок действия кода истёк — запросите новый.",
	too_many_attempts:
		"Слишком много неверных попыток. Запросите новый код и введите его заново.",
	invalid_token: "Сессия подтверждения истекла. Начните заново.",
	invalid_credentials: "Неверный пароль.",
	email_already_verified: "Адрес уже подтверждён — можно входить.",
	two_factor_state: "Настройка уже в этом состоянии — обновите страницу.",
	password_unchanged: "Новый пароль совпадает с текущим — придумайте другой.",
	password_not_temporary: "Пароль уже сменён — войдите с ним обычным способом.",
	forbidden: "Недостаточно прав для этого действия.",
	validation_failed: "Проверьте правильность заполнения полей.",
	mail_delivery_failed:
		"Не удалось отправить письмо. Попробуйте ещё раз через минуту.",
};

export function codeErrorMessage(error: unknown): string {
	return (
		CODE_MESSAGES[authErrorCode(error)] ??
		"Что-то пошло не так. Попробуйте ещё раз."
	);
}
