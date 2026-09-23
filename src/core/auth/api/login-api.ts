import type { HttpSuccessResponse } from "@/shared/model";
import type { LoginOutcome } from "../model/auth.type";
import { axiosClientAuth } from "./axios-client-auth";
import {
	type ChallengePayload,
	mapChallenge,
	mapUser,
	type UserPayload,
} from "./lib/mappers";

interface LoginCredentials {
	email: string;
	password: string;
}

interface LoginApiPayload {
	mfa_required: boolean;
	user?: UserPayload;
	verification?: ChallengePayload;
}

/**
 * Первый шаг входа. Токены доступа и обновления бэкенд выдаёт только через
 * httpOnly-куки (Set-Cookie на этот же ответ) — в теле их нет.
 *
 * Если у аккаунта включён второй фактор, сессия здесь ещё не открыта:
 * бэкенд ставит короткоживущую mfa_token-куку и ждёт вызова verifyMfaApi.
 */
export async function loginApi(
	credentials: LoginCredentials,
): Promise<HttpSuccessResponse<LoginOutcome>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<LoginApiPayload>
	>(`/auth/login`, credentials);

	const payload = result.data.data;

	if (payload.mfa_required) {
		if (!payload.verification) {
			throw new Error("auth: mfa_required response without verification data");
		}
		return {
			data: {
				mfaRequired: true,
				challenge: mapChallenge(payload.verification),
			},
		};
	}

	if (!payload.user) {
		throw new Error("auth: login response without user data");
	}

	return { data: { mfaRequired: false, user: mapUser(payload.user) } };
}
