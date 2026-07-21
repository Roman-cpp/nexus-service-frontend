import axios, { type AxiosInstance } from "axios";
import {
	logErrorResponse,
	logSuccessfulResponse,
} from "../../http-client/axios-client/lib/axios-dev-logger";
import { clearSession } from "./clearSession";
import { getToken } from "./getToken";
import { refreshToken } from "./refreshToken";

declare module "axios" {
	interface InternalAxiosRequestConfig {
		metadata?: { startTime: number };
		_retry?: boolean;
	}
}

// Общий на все клиенты: если два запроса из разных сервисов словят 401
// одновременно, refresh должен выполниться один раз, а не по разу на клиента.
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

/**
 * Axios-инстанс с baseURL сервиса за gateway + общей логикой:
 * Bearer-токен на запрос, dev-логирование, single-flight refresh на 401.
 */
export function createApiClient(baseURL: string): AxiosInstance {
	const instance = axios.create({
		baseURL,
		withCredentials: true,
		timeout: 15000,
		headers: {
			"Content-Type": "application/json",
		},
	});

	instance.interceptors.request.use((config) => {
		config.metadata = { startTime: Date.now() };

		const token = getToken();
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}

		return config;
	});

	instance.interceptors.response.use(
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
			// сам /auth/refresh не ретраим — иначе рекурсия при протухшем refresh-токене
			const isRefreshCall = originalRequest?.url?.includes("/auth/refresh");

			if (
				error.response?.status === 401 &&
				!originalRequest._retry &&
				!isRefreshCall
			) {
				if (isRefreshing) {
					return new Promise<void>((resolve, reject) => {
						failedQueue.push({ resolve, reject });
					}).then(() => instance(originalRequest));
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
					return instance(originalRequest);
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

	return instance;
}
