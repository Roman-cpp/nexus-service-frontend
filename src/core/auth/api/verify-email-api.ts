import type { HttpSuccessResponse } from "@/shared/model";
import type { User } from "../model/user.type";
import { axiosClientAuth } from "./axios-client-auth";
import { mapUser, type UserPayload } from "./lib/mappers";

interface VerifyEmailApiPayload {
	user: UserPayload;
}

/**
 * Второй шаг регистрации. При успехе бэкенд сразу ставит куки сессии —
 * логиниться заново не нужно.
 */
export async function verifyEmailApi(
	email: string,
	code: string,
): Promise<HttpSuccessResponse<User>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<VerifyEmailApiPayload>
	>(`/auth/verify-email`, { email, code });

	return { data: mapUser(result.data.data.user) };
}
