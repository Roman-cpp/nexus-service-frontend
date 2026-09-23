import type { HttpSuccessResponse } from "@/shared/model";
import type { User } from "../model/user.type";
import { axiosClientAuth } from "./axios-client-auth";
import { mapUser, type UserPayload } from "./lib/mappers";

interface GetMeApiPayload {
	user: UserPayload;
}

interface GetMeResponse {
	user: User;
}

export async function getMeApi(): Promise<HttpSuccessResponse<GetMeResponse>> {
	const result =
		await axiosClientAuth.get<HttpSuccessResponse<GetMeApiPayload>>(`/auth/me`);

	return { data: { user: mapUser(result.data.data.user) } };
}
