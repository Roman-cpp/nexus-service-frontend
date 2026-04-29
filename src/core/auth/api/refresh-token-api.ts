import type { HttpSuccessResponse } from "@/shared/model";
import type { Role as UserRole } from "../model/user.type";
import { axiosClientAuth } from "./axios-client-auth";

interface RefreshTokenApiPayload {
  user: {
    user_id: string;
    email: string;
    name: string;
    role: UserRole;
  };
  access_token: string;
  refresh_token: string;
}

interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
}
export async function refreshTokenApi(): Promise<HttpSuccessResponse<RefreshTokenResponse>> {
  const result = await axiosClientAuth.post<HttpSuccessResponse<RefreshTokenApiPayload>>(
    `/auth/refresh`,
  );

  const payload = result.data.data;

  return {
    data: {
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
    },
  };
}
