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

interface VerifyPayload {
	user: UserPayload;
}

interface ResendPayload {
	verification: ChallengePayload;
}

/**
 * Второй шаг входа. Кто именно подтверждает вход, бэкенд берёт из
 * httpOnly-куки mfa_token, поставленной на первом шаге, — в JS этот токен
 * не попадает и передавать его отсюда не нужно.
 */
export async function verifyMfaApi(
	code: string,
): Promise<HttpSuccessResponse<User>> {
	const result = await axiosClientAuth.post<HttpSuccessResponse<VerifyPayload>>(
		`/auth/mfa/verify`,
		{ code },
	);

	return { data: mapUser(result.data.data.user) };
}

/** Новый код входа. Заодно продлевает окно ввода: кука mfa_token обновляется. */
export async function resendMfaApi(): Promise<
	HttpSuccessResponse<CodeChallenge>
> {
	const result =
		await axiosClientAuth.post<HttpSuccessResponse<ResendPayload>>(
			`/auth/mfa/resend`,
		);

	return { data: mapChallenge(result.data.data.verification) };
}
