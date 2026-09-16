import type { HttpSuccessResponse } from "@/shared/model";
import type { CodeChallenge } from "../model/auth.type";
import { axiosClientAuth } from "./axios-client-auth";
import { type ChallengePayload, mapChallenge } from "./lib/mappers";

interface ResendApiPayload {
	verification: ChallengePayload;
}

/**
 * Повторная отправка кода подтверждения почты. Отвечает одинаково и для
 * известного, и для неизвестного адреса — по ответу нельзя узнать,
 * зарегистрирован ли кто-то с такой почтой.
 */
export async function resendCodeApi(
	email: string,
): Promise<HttpSuccessResponse<CodeChallenge>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<ResendApiPayload>
	>(`/auth/resend-code`, { email });

	return { data: mapChallenge(result.data.data.verification) };
}
