import axios from "axios";
import { envConfig } from "@/shared/config";
import type { HttpSuccessResponse } from "@/shared/model";
import type { User, Role as UserRole } from "../model/user.type";

interface LoginCredentials {
  email: string;
  password: string;
}

interface LoginApiPayload {
  user: {
    user_id: string;
    email: string;
    name: string;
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
  const result = await axios
    .create({
      baseURL: `${envConfig.service.centralManager}/api/v1`,
      timeout: 15000,
      headers: {
        "Content-Type": "application/json",
      },
    })
    .post<HttpSuccessResponse<LoginApiPayload>>(`/auth/login`, credentials);

  const payload = result.data.data;

  return {
    data: {
      user: {
        id: payload.user.user_id,
        name: payload.user.name,
        email: payload.user.email,
        role: payload.user.role,
      },
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
    },
  };
}
