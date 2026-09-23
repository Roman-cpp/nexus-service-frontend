import type { HttpSuccessResponse } from "@/shared/model";
import type { CodeChallenge } from "../model/auth.type";
import { axiosClientAuth } from "./axios-client-auth";
import { type ChallengePayload, mapChallenge } from "./lib/mappers";

export interface RegisterCredentials {
	lastName: string;
	firstName: string;
	patronymic?: string | null;
	email: string;
	password: string;
}

interface RegisterApiPayload {
	verification: ChallengePayload;
}

/**
 * Первый шаг регистрации. Сессию не открывает: аккаунт заведён, но войти
 * им нельзя, пока адрес не подтверждён кодом из письма.
 */
export async function registerApi(
	credentials: RegisterCredentials,
): Promise<HttpSuccessResponse<CodeChallenge>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<RegisterApiPayload>
	>(`/auth/register`, {
		last_name: credentials.lastName,
		first_name: credentials.firstName,
		patronymic: credentials.patronymic ?? null,
		email: credentials.email,
		password: credentials.password,
	});

	return { data: mapChallenge(result.data.data.verification) };
}
