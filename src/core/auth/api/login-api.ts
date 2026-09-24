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

	return { data: mapLoginOutcome(result.data.data) };
}

interface ChangeInitialPasswordCredentials extends LoginCredentials {
	newPassword: string;
}

/**
 * Замена временного пароля, выданного модератором. Вход с временным паролем
 * сессию не открывает (ошибка password_change_required) — сюда приходят
 * с тем же email и паролем плюс новым паролем. Отвечает как loginApi:
 * пароль сменён, и вход сразу продолжается — сессией или вторым фактором.
 */
export async function changeInitialPasswordApi(
	credentials: ChangeInitialPasswordCredentials,
): Promise<HttpSuccessResponse<LoginOutcome>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<LoginApiPayload>
	>(`/auth/password/initial`, {
		email: credentials.email,
		password: credentials.password,
		new_password: credentials.newPassword,
	});

	return { data: mapLoginOutcome(result.data.data) };
}

function mapLoginOutcome(payload: LoginApiPayload): LoginOutcome {
	if (payload.mfa_required) {
		if (!payload.verification) {
			throw new Error("auth: mfa_required response without verification data");
		}
		return {
			mfaRequired: true,
			challenge: mapChallenge(payload.verification),
		};
	}

	if (!payload.user) {
		throw new Error("auth: login response without user data");
	}

	return { mfaRequired: false, user: mapUser(payload.user) };
}
