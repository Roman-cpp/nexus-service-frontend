import type { HttpSuccessResponse } from "@/shared/model";
import type { CodeChallenge } from "../model/auth.type";
import type { User } from "../model/user.type";
import { axiosClientAuth } from "./axios-client-auth";
import {
	type ChallengePayload,
	mapChallenge,
	mapUser,
	type UserPayload,
} from "./lib/mappers";

interface ChallengeResponse {
	verification: ChallengePayload;
}

interface UserResponse {
	user: UserPayload;
}

/**
 * Запрос на включение второго фактора. Требует пароль: включать подтверждение
 * входа не должен уметь тот, кто просто перехватил открытую сессию.
 */
export async function enableTwoFactorApi(
	password: string,
): Promise<HttpSuccessResponse<CodeChallenge>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<ChallengeResponse>
	>(`/auth/2fa/enable`, { password });

	return { data: mapChallenge(result.data.data.verification) };
}

/** Подтверждение включения кодом из письма — проверяет, что ящик доступен. */
export async function confirmTwoFactorApi(
	code: string,
): Promise<HttpSuccessResponse<User>> {
	const result = await axiosClientAuth.post<HttpSuccessResponse<UserResponse>>(
		`/auth/2fa/confirm`,
		{ code },
	);

	return { data: mapUser(result.data.data.user) };
}

export async function disableTwoFactorApi(
	password: string,
): Promise<HttpSuccessResponse<User>> {
	const result = await axiosClientAuth.post<HttpSuccessResponse<UserResponse>>(
		`/auth/2fa/disable`,
		{ password },
	);

	return { data: mapUser(result.data.data.user) };
}
