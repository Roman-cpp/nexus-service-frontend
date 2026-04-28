import axios from "axios";
import { clearSession, getToken, refreshToken } from "@/core/auth";
import { logErrorResponse, logSuccessfulResponse } from "../../http-client/axios-client/lib/axios-dev-logger";
import { envConfig } from "@/shared/config";

declare module "axios" {
  interface InternalAxiosRequestConfig {
    metadata?: { startTime: number };
  }
}

export const axiosClientAuth = axios.create({
  baseURL: `${envConfig.service.auth}`,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: () => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown) {
  for (const item of failedQueue) {
    if (error) {
      item.reject(error);
    } else {
      item.resolve();
    }
  }
  failedQueue = [];
}

axiosClientAuth.interceptors.request.use((config) => {
  config.metadata = { startTime: Date.now() };

  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

axiosClientAuth.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      logSuccessfulResponse(response);
    }

    return response;
  },
  async (error) => {
    if (import.meta.env.DEV) {
      logErrorResponse(error);
    }

    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise<void>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => axiosClientAuth(originalRequest));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await refreshToken();

        const newToken = getToken();
        if (!newToken) {
          throw new Error("No token after refresh");
        }

        processQueue(null);
        return axiosClientAuth(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        clearSession();
        window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);
