import type { HttpSuccessResponse } from "@/shared/model";
import type { User } from "../model/user.type";
import { axiosClientAuth } from "./axios-client-auth";

interface GetMeApiPayload {
  user: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    patronymic: string | null;
  }
}

interface GetMeResponse {
	user: User;
}

export async function getMeApi(): Promise<HttpSuccessResponse<GetMeResponse>> {
	const result =
		await axiosClientAuth.get<HttpSuccessResponse<GetMeApiPayload>>(`/auth/me`);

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
