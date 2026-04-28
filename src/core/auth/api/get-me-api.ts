import { axiosClientCentralManager } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type { User, Role as UserRole } from "../model/user.type";

interface GetMeApiPayload {
  user_id: string;
  email: string;
  name: string;
  role: UserRole;
}

interface GetMeResponse {
  user: User;
}

export async function getMeApi(): Promise<HttpSuccessResponse<GetMeResponse>> {
  const result =
    await axiosClientCentralManager.get<HttpSuccessResponse<GetMeApiPayload>>(`/users/me`);

  const payload = result.data.data;

  return {
    data: {
      user: {
        id: payload.user_id,
        name: payload.name,
        email: payload.email,
        role: payload.role,
      },
    },
  };
}
