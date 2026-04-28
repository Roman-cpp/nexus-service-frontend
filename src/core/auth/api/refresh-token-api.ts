import axios from "axios";
import { envConfig } from "@/shared/config";
import type { HttpSuccessResponse } from "@/shared/model";
import type { Role as UserRole } from "../model/user.type";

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
  const result = await axios.post<HttpSuccessResponse<RefreshTokenApiPayload>>(
    `${envConfig.service.centralManager}/api/v1/auth/refresh`,
    {
      timeout: 15000,
      withCredentials: true,
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  const payload = result.data.data;

  return {
    data: {
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
    },
  };
}
