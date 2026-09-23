import type { HttpSuccessResponse } from "@/shared/model";
import type { CodeChallenge } from "../model/auth.type";
import { axiosClientAuth } from "./axios-client-auth";
import { type ChallengePayload, mapChallenge } from "./lib/mappers";

interface ForgotPasswordApiPayload {
	verification: ChallengePayload;
}

export interface ResetPasswordCredentials {
	email: string;
	code: string;
	password: string;
}

/**
 * Первый шаг сброса: код на почту. Отвечает одинаково и для известного,
 * и для неизвестного адреса — письмо уходит только существующему
 * подтверждённому аккаунту, но по ответу этого не узнать.
 */
export async function forgotPasswordApi(
	email: string,
): Promise<HttpSuccessResponse<CodeChallenge>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<ForgotPasswordApiPayload>
	>(`/auth/password/forgot`, { email });

	return { data: mapChallenge(result.data.data.verification) };
}

/**
 * Второй шаг: код из письма плюс новый пароль. Сессию бэкенд намеренно
 * не открывает (иначе сброс обходил бы второй фактор) и отзывает все
 * существующие — после успеха нужно войти заново.
 */
export async function resetPasswordApi(
	credentials: ResetPasswordCredentials,
): Promise<void> {
	await axiosClientAuth.post(`/auth/password/reset`, credentials);
}
