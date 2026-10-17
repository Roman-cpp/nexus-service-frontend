/*
 * Подписка этого браузера на Web Push. Подписку выдаёт push-сервис браузера
 * (Google, Mozilla, Apple) через service worker — без него её не получить,
 * поэтому в dev-режиме Vite, где SW не регистрируется, push недоступен.
 */

export function isPushSupported(): boolean {
	return (
		typeof window !== "undefined" &&
		"serviceWorker" in navigator &&
		"PushManager" in window &&
		"Notification" in window
	);
}

/**
 * iPhone и iPad дают push только приложению, добавленному на экран
 * «Домой» (iOS 16.4+). В Safari-вкладке PushManager просто нет — и
 * объяснить это надо иначе, чем «браузер не поддерживает».
 */
export function isIosBrowserTab(): boolean {
	const ua = navigator.userAgent;
	const ios =
		/iPad|iPhone|iPod/.test(ua) ||
		// iPadOS 13+ представляется Mac'ом, отличается сенсорным экраном
		(ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
	const standalone =
		window.matchMedia("(display-mode: standalone)").matches ||
		(navigator as Navigator & { standalone?: boolean }).standalone === true;
	return ios && !standalone;
}

export async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
	if (!isPushSupported()) return null;
	return (await navigator.serviceWorker.getRegistration()) ?? null;
}

export async function getCurrentSubscription(): Promise<PushSubscription | null> {
	const registration = await getRegistration();
	return registration ? registration.pushManager.getSubscription() : null;
}

/** VAPID-ключ из base64url в байты — так его принимает pushManager.subscribe. */
function keyToBytes(base64url: string): Uint8Array<ArrayBuffer> {
	const padded = base64url.padEnd(Math.ceil(base64url.length / 4) * 4, "=");
	const binary = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
	const bytes = new Uint8Array(new ArrayBuffer(binary.length));
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	return bytes;
}

/**
 * Подписывает браузер. Подписка с другим ключом (сервер сменил VAPID)
 * пересоздаётся: со старым ключом push-сервис сообщения не примет.
 */
export async function subscribeDevice(
	registration: ServiceWorkerRegistration,
	publicKey: string,
): Promise<PushSubscription> {
	const key = keyToBytes(publicKey);
	const existing = await registration.pushManager.getSubscription();
	if (existing) {
		const current = existing.options.applicationServerKey;
		const same =
			current !== null &&
			new Uint8Array(current).every((b, i) => b === key[i]) &&
			current.byteLength === key.byteLength;
		if (same) return existing;
		await existing.unsubscribe();
	}

	return registration.pushManager.subscribe({
		// уведомление обязано быть видимым: тихие push браузеры не разрешают
		userVisibleOnly: true,
		applicationServerKey: key,
	});
}
