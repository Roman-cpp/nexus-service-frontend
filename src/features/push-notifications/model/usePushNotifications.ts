import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/core/toast";
import {
	deletePushSubscriptionApi,
	getPushConfigApi,
	savePushSubscriptionApi,
	sendTestPushApi,
} from "../api/push-api";
import {
	getCurrentSubscription,
	getRegistration,
	isIosBrowserTab,
	isPushSupported,
	subscribeDevice,
} from "../lib/pushDevice";

/**
 * Состояние уведомлений на этом устройстве:
 * - server-off — на сервере не заданы VAPID-ключи;
 * - ios-tab — iPhone/iPad в Safari: push только у приложения с экрана «Домой»;
 * - unsupported — браузер не умеет Web Push;
 * - no-sw — нет service worker (dev-режим, приватное окно);
 * - denied — пользователь запретил уведомления в браузере;
 * - off / on — можно включить / включены.
 */
export type PushState =
	| "loading"
	| "server-off"
	| "ios-tab"
	| "unsupported"
	| "no-sw"
	| "denied"
	| "off"
	| "on";

type DeviceState = Exclude<PushState, "loading" | "server-off">;

async function detectDevice(): Promise<DeviceState> {
	if (!isPushSupported()) return isIosBrowserTab() ? "ios-tab" : "unsupported";
	if (Notification.permission === "denied") return "denied";
	if (!(await getRegistration())) return "no-sw";
	const subscription = await getCurrentSubscription();
	return subscription && Notification.permission === "granted" ? "on" : "off";
}

export function usePushNotifications() {
	const config = useQuery({
		queryKey: ["push", "config"],
		queryFn: getPushConfigApi,
		staleTime: Number.POSITIVE_INFINITY,
	});
	const [device, setDevice] = useState<DeviceState | null>(null);
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		let cancelled = false;
		void detectDevice().then(async (state) => {
			if (cancelled) return;
			setDevice(state);
			// Подписка браузера жива — напоминаем о ней серверу: он мог её
			// удалить (push-сервис ответил 410), или в этом браузере сменили
			// аккаунт. PUT идемпотентен, лишний раз он ничего не испортит.
			if (state === "on") {
				const subscription = await getCurrentSubscription();
				if (subscription) {
					await savePushSubscriptionApi(subscription.toJSON()).catch(() => {});
				}
			}
		});
		return () => {
			cancelled = true;
		};
	}, []);

	const state: PushState =
		config.isPending || device === null
			? "loading"
			: !config.data?.enabled
				? "server-off"
				: device;

	const enable = useCallback(async () => {
		if (!config.data?.enabled) return;
		setBusy(true);
		try {
			// разрешение спрашиваем только по нажатию: браузеры глушат
			// запросы без действия пользователя
			const permission = await Notification.requestPermission();
			if (permission !== "granted") {
				setDevice(permission === "denied" ? "denied" : "off");
				return;
			}
			const registration = await getRegistration();
			if (!registration) {
				setDevice("no-sw");
				return;
			}
			const subscription = await subscribeDevice(
				registration,
				config.data.publicKey,
			);
			await savePushSubscriptionApi(subscription.toJSON());
			setDevice("on");
			toast({ title: "Уведомления включены", variant: "success" });
		} catch {
			toast({ title: "Не удалось включить уведомления", variant: "error" });
		} finally {
			setBusy(false);
		}
	}, [config.data]);

	const disable = useCallback(async () => {
		setBusy(true);
		try {
			const subscription = await getCurrentSubscription();
			if (subscription) {
				// сначала сервер: отписка в браузере необратима, и при сбое
				// запроса сервер слал бы на мёртвый адрес до первого 410
				await deletePushSubscriptionApi(subscription.endpoint);
				await subscription.unsubscribe();
			}
			setDevice("off");
		} catch {
			toast({ title: "Не удалось выключить уведомления", variant: "error" });
		} finally {
			setBusy(false);
		}
	}, []);

	const test = useCallback(async () => {
		setBusy(true);
		try {
			const delivered = await sendTestPushApi();
			toast(
				delivered > 0
					? { title: "Пробное уведомление отправлено", variant: "success" }
					: {
							title: "Нет подписанных устройств",
							description: "Включите уведомления ещё раз.",
							variant: "error",
						},
			);
		} catch {
			toast({ title: "Не удалось отправить", variant: "error" });
		} finally {
			setBusy(false);
		}
	}, []);

	return { state, busy, enable, disable, test };
}

/** Что сказать пользователю о состоянии, если уведомления не включены. */
export const PUSH_STATE_HINTS: Partial<Record<PushState, string>> = {
	"server-off": "Уведомления на сервере не настроены.",
	"ios-tab":
		"На iPhone уведомления работают только в приложении: «Поделиться» → «На экран „Домой“», затем откройте Nexus оттуда.",
	unsupported: "Этот браузер не поддерживает уведомления.",
	"no-sw":
		"Уведомления работают в установленном приложении или в собранной версии сайта.",
	denied:
		"Уведомления запрещены в настройках браузера — разрешите их для этого сайта.",
	off: "Уведомления на этом устройстве выключены.",
};
