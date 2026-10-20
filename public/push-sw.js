/*
 * Web Push в service worker. Подключается к сгенерированному workbox SW
 * через workbox.importScripts (vite.config.ts) — отдельным файлом, потому
 * что generateSW своего кода в воркер не пускает.
 *
 * Сервер шлёт JSON {title, body, url, tag} (nexus-service, push.Message).
 */

self.addEventListener("push", (event) => {
	let data = {};
	try {
		data = event.data ? event.data.json() : {};
	} catch {
		// не JSON — показываем как есть, но не теряем уведомление
		data = { body: event.data ? event.data.text() : "" };
	}

	event.waitUntil(
		self.registration.showNotification(data.title || "Nexus", {
			body: data.body || "",
			tag: data.tag || undefined,
			// новое напоминание того же мероприятия заменяет прежнее, но
			// всё равно звучит
			renotify: Boolean(data.tag),
			icon: "/img/pwa-192x192.png",
			badge: "/img/pwa-192x192.png",
			data: { url: data.url || "/" },
		}),
	);
});

self.addEventListener("notificationclick", (event) => {
	event.notification.close();

	// Только путь внутри приложения: уведомление не должно уводить на чужой
	// сайт, даже если в url пришло что-то иное.
	const raw = (event.notification.data && event.notification.data.url) || "/";
	const target = new URL(raw, self.location.origin);
	const url =
		target.origin === self.location.origin ? target.href : self.location.origin;

	event.waitUntil(
		self.clients
			.matchAll({ type: "window", includeUncontrolled: true })
			.then((windows) => {
				// уже открытое окно приложения — переводим его на мероприятие,
				// а не плодим вкладки
				for (const win of windows) {
					if (new URL(win.url).origin === self.location.origin) {
						return win.focus().then((w) => (w ? w.navigate(url) : undefined));
					}
				}
				return self.clients.openWindow(url);
			}),
	);
});
