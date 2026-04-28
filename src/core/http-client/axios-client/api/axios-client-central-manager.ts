import axios from "axios";
import { clearSession, getToken, refreshToken } from "@/core/auth";
import { logErrorResponse, logSuccessfulResponse } from "./../lib/axios-dev-logger";
import { envConfig } from "@/shared/config";

declare module "axios" {
  interface InternalAxiosRequestConfig {
    metadata?: { startTime: number };
  }
}

export const axiosClientCentralManager = axios.create({
  baseURL: `${envConfig.service.gateway}/nexus/v1/`,
  timeout: 15000,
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

axiosClientCentralManager.interceptors.request.use((config) => {
  config.metadata = { startTime: Date.now() };

  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

axiosClientCentralManager.interceptors.response.use(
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
        }).then(() => axiosClientCentralManager(originalRequest));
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
        return axiosClientCentralManager(originalRequest);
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
