import axios, { type AxiosInstance } from "axios";
import {
	logErrorResponse,
	logSuccessfulResponse,
} from "../../http-client/axios-client/lib/axios-dev-logger";
import { refreshTokenApi } from "../api/refresh-token-api";
import { clearSession } from "./clearSession";

declare module "axios" {
	interface InternalAxiosRequestConfig {
		metadata?: { startTime: number };
		_retry?: boolean;
	}
}

// Сериализуем refresh через именованный Web Lock — это мьютекс на уровне
// браузера, а не JS-переменная одного модуля, поэтому работает и между
// вкладками одного origin. Это важно: бэкенд ротирует refresh_token при
// каждом вызове и детектит повторное использование как угон сессии — если
// две вкладки почти одновременно рефрешат один и тот же (уже устаревший
// у одной из них) токен, вторая попытка получает invalid_token и по
// детектору кражи обнуляет ВСЕ сессии пользователя. При сериализации через
// лок каждый вызов читает актуальную на этот момент refresh-куку (она не
// кешируется в JS), поэтому лишний "повторный" refresh просто ещё раз
// успешно ротирует токен, а не ловит false-positive угон.
async function singleFlightRefresh(): Promise<void> {
	if (typeof navigator !== "undefined" && "locks" in navigator) {
		await navigator.locks.request("nexus-auth-refresh", () =>
			refreshTokenApi(),
		);
		return;
	}
	await refreshTokenApi();
}

/**
 * Axios-инстанс с baseURL сервиса за gateway + общей логикой:
 * dev-логирование, single-flight refresh на 401. Авторизация полностью
 * на httpOnly-куках (withCredentials) — access-токен в JS не хранится
 * и вручную не проставляется.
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
				originalRequest._retry = true;

				try {
					await singleFlightRefresh();
					return instance(originalRequest);
				} catch (refreshError) {
					// Редирект не форсируем здесь: это фоновый запрос, а не навигация.
					// Хард-релоад на /login запускал бы весь бутстрап заново (включая
					// собственный loadSession → 401 → refresh → 401 → редирект),
					// т.е. бесконечный цикл перезагрузок для гостя без сессии.
					// isAuth сбрасывается, и ближайший authLoader/guestLoader сам
					// решит, нужен ли SPA-редирект на /login.
					clearSession();
					return Promise.reject(refreshError);
				}
			}

			return Promise.reject(error);
		},
	);

	return instance;
}
