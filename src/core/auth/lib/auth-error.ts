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
	| "qr_expired"
	| "qr_state"
	| "protected_account"
	| "account_not_deleted"
	| "restore_expired"
	| "unknown";

interface AuthErrorBody {
	code?: string;
	message?: string;
}

// auth-service отдаёт ошибку в обёртке {error: {code, message}, meta}, как
// и остальные сервисы. Плоский {code, message} — прежний формат, до перехода
// бэкенда на platform/httpx; разбирается на случай, если фронт выкатят
// раньше бэкенда.
export function errorBody(data: unknown): AuthErrorBody | null {
	if (!data || typeof data !== "object") return null;

	const nested = (data as { error?: unknown }).error;
	if (nested && typeof nested === "object") return nested as AuthErrorBody;

	return data as AuthErrorBody;
}

function responseErrorBody(error: unknown): AuthErrorBody | null {
	if (!isAxiosError(error)) return null;
	return errorBody(error.response?.data);
}

export function authErrorCode(error: unknown): AuthErrorCode {
	return (responseErrorBody(error)?.code as AuthErrorCode) ?? "unknown";
}

export function authErrorMessage(error: unknown, fallback: string): string {
	return responseErrorBody(error)?.message ?? fallback;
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
	qr_expired: "QR-код устарел — обновите его на экране входа.",
	qr_state: "Этот QR-код уже отсканирован другим аккаунтом.",
	protected_account: "Свой аккаунт и аккаунты модераторов удалить нельзя.",
	account_not_deleted:
		"Аккаунт не удалён — навсегда удаляются только уже удалённые.",
	restore_expired: "Срок восстановления аккаунта истёк.",
};

export function codeErrorMessage(error: unknown): string {
	return (
		CODE_MESSAGES[authErrorCode(error)] ??
		"Что-то пошло не так. Попробуйте ещё раз."
	);
}
