import { isAxiosError } from "axios";

function errorCode(error: unknown): string | undefined {
	if (!isAxiosError<{ error?: { code?: string } }>(error)) return undefined;
	return error.response?.data?.error?.code;
}

/** Страницу изменили после того, как её открыли на правку. */
export function isVersionConflict(error: unknown): boolean {
	return errorCode(error) === "VERSION_CONFLICT";
}

export function isNotFound(error: unknown): boolean {
	return isAxiosError(error) && error.response?.status === 404;
}

/** Место под картинки вики закончилось. */
export function isQuotaExceeded(error: unknown): boolean {
	return errorCode(error) === "QUOTA_EXCEEDED";
}

/** Сервер (или шлюз) не принял файл по размеру. */
export function isTooLarge(error: unknown): boolean {
	return isAxiosError(error) && error.response?.status === 413;
}
