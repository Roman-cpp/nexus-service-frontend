import type { HttpSuccessResponse } from "@/shared/model";
import type { User } from "../model/user.type";
import { axiosClientAuth } from "./axios-client-auth";

interface LoginCredentials {
	email: string;
	password: string;
}

interface LoginApiPayload {
	user: {
		id: string;
		email: string;
		first_name: string;
		last_name: string;
		patronymic: string | null;
	};
}

interface LoginResponse {
	user: User;
}

// Токены доступа и обновления бэкенд выдаёт только через httpOnly-куки
// (Set-Cookie на этот же ответ) — в теле их нет.
export async function loginApi(
	credentials: LoginCredentials,
): Promise<HttpSuccessResponse<LoginResponse>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<LoginApiPayload>
	>(`/auth/login`, credentials);

	const payload = result.data.data.user;

	return {
		data: {
			user: {
				id: payload.id,
				firstName: payload.first_name,
				lastName: payload.last_name,
				patronymic: payload.patronymic,
				email: payload.email,
			},
		},
	};
}
