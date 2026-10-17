import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";

export interface PushConfig {
	enabled: boolean;
	/** VAPID-ключ сервера, base64url. */
	publicKey: string;
}

export async function getPushConfigApi(): Promise<PushConfig> {
	const result =
		await axiosClientNexus.get<
			HttpSuccessResponse<{ enabled: boolean; public_key: string }>
		>("/push/config");
	const { enabled, public_key } = result.data.data;
	return { enabled, publicKey: public_key };
}

/** Тело — PushSubscription.toJSON() как есть: сервер ждёт ровно его. */
export async function savePushSubscriptionApi(
	subscription: PushSubscriptionJSON,
): Promise<void> {
	await axiosClientNexus.put("/push/subscriptions", subscription);
}

export async function deletePushSubscriptionApi(
	endpoint: string,
): Promise<void> {
	await axiosClientNexus.delete("/push/subscriptions", { data: { endpoint } });
}

/** Пробное уведомление; в ответе — на сколько устройств оно ушло. */
export async function sendTestPushApi(): Promise<number> {
	const result =
		await axiosClientNexus.post<HttpSuccessResponse<{ delivered: number }>>(
			"/push/test",
		);
	return result.data.data.delivered;
}
