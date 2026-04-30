import type { HttpSuccessResponse } from "@/shared/model";
import type { User, Role as UserRole } from "../model/user.type";
import { axiosClientAuth } from "./axios-client-auth";

interface LoginCredentials {
	email: string;
	password: string;
}

interface LoginApiPayload {
	user: {
		user_id: string;
		email: string;
		first_name: string;
    last_name: string;
    patronymic?: string;
		role: UserRole;
	};
	access_token: string;
	refresh_token: string;
}

interface LoginResponse {
	user: User;
	accessToken: string;
	refreshToken: string;
}

export async function loginApi(
	credentials: LoginCredentials,
): Promise<HttpSuccessResponse<LoginResponse>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<LoginApiPayload>
	>(`/auth/login`, credentials);

	const payload = result.data.data;

	return {
		data: {
			user: {
				id: payload.user.user_id,
				firstName: payload.user.first_name,
        lastName: payload.user.last_name,
        patronymic: payload.user.patronymic,
				email: payload.user.email,
				role: payload.user.role,
			},
			accessToken: payload.access_token,
			refreshToken: payload.refresh_token,
		},
	};
}
