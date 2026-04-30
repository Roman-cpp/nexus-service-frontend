import type { HttpSuccessResponse } from "@/shared/model";
import type { User, Role as UserRole } from "../model/user.type";
import { axiosClientAuth } from "./axios-client-auth";

interface GetMeApiPayload {
	user_id: string;
	email: string;
	first_name: string;
	last_name: string;
	patronymic: string;
	role: UserRole;
}

interface GetMeResponse {
	user: User;
}

export async function getMeApi(): Promise<HttpSuccessResponse<GetMeResponse>> {
	const result =
		await axiosClientAuth.get<HttpSuccessResponse<GetMeApiPayload>>(`/auth/me`);

	const payload = result.data.data;

	return {
		data: {
			user: {
				id: payload.user_id,
				firstName: payload.first_name,
				lastName: payload.last_name,
				patronymic: payload.patronymic,
				email: payload.email,
				role: payload.role,
			},
		},
	};
}
