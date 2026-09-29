import { envConfig } from "@/shared/config";
import type { HttpSuccessResponse } from "@/shared/model";
import type {
	QrLoginRequester,
	QrLoginStatus,
	QrLoginTicket,
} from "../model/auth.type";
import type { User } from "../model/user.type";
import { axiosClientAuth } from "./axios-client-auth";
import { mapUser, type UserPayload } from "./lib/mappers";

interface TicketPayload {
	id: string;
	expires_at: string;
}

interface RequesterPayload {
	requester: {
		ip: string;
		user_agent: string;
		created_at: string;
		expires_at: string;
	};
}

interface UserResponse {
	user: UserPayload;
}

// ---- компьютер (сессии ещё нет) ----

/**
 * Новая заявка на вход по QR. Секрет заявки бэкенд кладёт в httpOnly-куку
 * qr_login — в JS он не попадает, по нему потом забирается сессия.
 */
export async function startQrLoginApi(): Promise<
	HttpSuccessResponse<QrLoginTicket>
> {
	const result =
		await axiosClientAuth.post<HttpSuccessResponse<TicketPayload>>(
			`/auth/qr/start`,
		);

	const { id, expires_at } = result.data.data;
	return { data: { id, expiresAt: new Date(expires_at) } };
}

/**
 * Поток статусов заявки (Server-Sent Events). EventSource не умеет в axios,
 * поэтому адрес собирается здесь же, рядом с остальными эндпоинтами. Кука
 * qr_login уходит сама: запрос same-origin.
 *
 * id — заявка, чей QR на экране. Если кука успела перезаписаться другим
 * start (вторая вкладка, двойной рендер), бэкенд ответит 410, и onError
 * увидит закрытый поток — это сигнал завести новую заявку.
 */
export function openQrLoginEvents(
	id: string,
	onStatus: (status: QrLoginStatus) => void,
	onError: () => void,
): EventSource {
	const url = `${envConfig.service.auth}/auth/qr/events?id=${encodeURIComponent(id)}`;
	const source = new EventSource(url, { withCredentials: true });

	source.addEventListener("status", (event) => {
		const { status } = JSON.parse((event as MessageEvent<string>).data) as {
			status: QrLoginStatus;
		};
		onStatus(status);
	});
	source.onerror = onError;

	return source;
}

/**
 * Последний шаг: подтверждённая заявка меняется на сессию (куки ставит
 * бэкенд). Отдельным запросом, потому что посреди SSE-потока куки уже не
 * выставить — заголовки ответа отправлены.
 */
export async function completeQrLoginApi(): Promise<HttpSuccessResponse<User>> {
	const result =
		await axiosClientAuth.post<HttpSuccessResponse<UserResponse>>(
			`/auth/qr/complete`,
		);

	return { data: mapUser(result.data.data.user) };
}

// ---- телефон (нужна сессия) ----

/**
 * Сканирование: заявка закрепляется за текущим аккаунтом, в ответ — кто
 * просит вход. Повторный вызов тем же аккаунтом безопасен (перезагрузка
 * страницы).
 */
export async function scanQrLoginApi(
	id: string,
): Promise<HttpSuccessResponse<QrLoginRequester>> {
	const result = await axiosClientAuth.post<
		HttpSuccessResponse<RequesterPayload>
	>(`/auth/qr/${encodeURIComponent(id)}/scan`);

	const { requester } = result.data.data;
	return {
		data: {
			ip: requester.ip,
			userAgent: requester.user_agent,
			createdAt: new Date(requester.created_at),
			expiresAt: new Date(requester.expires_at),
		},
	};
}

export async function approveQrLoginApi(id: string): Promise<void> {
	await axiosClientAuth.post(`/auth/qr/${encodeURIComponent(id)}/approve`);
}

export async function rejectQrLoginApi(id: string): Promise<void> {
	await axiosClientAuth.post(`/auth/qr/${encodeURIComponent(id)}/reject`);
}
