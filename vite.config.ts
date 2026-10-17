import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, loadEnv } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd());
	const devProxyTarget =
		env.VITE_SERVICE_GATEWAY_DEV_PROXY_TARGET ?? "http://localhost:8080";

	return {
		plugins: [
			react(),
			VitePWA({
				// Новая сборка активируется сама, без тоста «доступна новая версия»:
				// приложение не держит несохранённого состояния, ради которого стоило
				// бы откладывать перезагрузку.
				registerType: "autoUpdate",
				// null, а не "auto". С "auto" плагин генерировал registerSW.js, который
				// умеет ровно одно: navigator.serviceWorker.register(). Логики
				// обновления там нет вообще, поэтому новый SW перехватывал управление
				// (skipWaiting + clientsClaim), но уже отрисованная страница
				// оставалась на старом index.html из прекеша — то есть на старых
				// хешах css. Стили отставали до ручного F5.
				// Перезагрузку по факту обновления умеет только связка
				// virtual:pwa-register + workbox-window, её регистрируем из main.tsx.
				injectRegister: null,
				// Файлы из public/, на которые нет ссылок в бандле: иконки манифеста
				// плагин добавляет сам, а эти два — нет.
				includeAssets: ["favicon.svg", "img/apple-touch-icon.png"],
				manifest: {
					name: "Nexus",
					short_name: "Nexus",
					description: "Файлы, буфер обмена и закладки в одном месте",
					lang: "ru",
					start_url: "/",
					scope: "/",
					display: "standalone",
					orientation: "any",
					// Манифест не умеет в prefers-color-scheme, поэтому здесь светлая
					// тема; тёмную подхватывает <meta name="theme-color" media=…>
					// в index.html.
					background_color: "#f7f6f2",
					theme_color: "#f7f6f2",
					icons: [
						{
							src: "img/pwa-192x192.png",
							sizes: "192x192",
							type: "image/png",
						},
						{
							src: "img/pwa-512x512.png",
							sizes: "512x512",
							type: "image/png",
						},
						{
							src: "img/maskable-512x512.png",
							sizes: "512x512",
							type: "image/png",
							purpose: "maskable",
						},
					],
				},
				workbox: {
					// SPA-фолбэк: /files, /bookmarks и прочие маршруты отдают
					// index.html, дальше разбирает React Router.
					navigateFallback: "/index.html",
					// Без этого SW вернул бы HTML вместо ответа бэкенда. Все запросы
					// проекта — и API, и скачивание с предпросмотром файлов — идут под
					// /api (см. VITE_SERVICE_*), поэтому одного правила достаточно.
					navigateFallbackDenylist: [/^\/api/],
					// Обработчики push и клика по уведомлению (напоминания о
					// мероприятиях). Лежат в public/, workbox их только подключает.
					importScripts: ["push-sw.js"],
				},
			}),
		],
		resolve: {
			alias: {
				"@": path.resolve(__dirname, "./src"),
			},
		},
		// Зависимости просмотра markdown грузятся лениво, поэтому Vite
		// обнаружил бы их только в момент первого открытия модалки — и тут же
		// запустил бы переоптимизацию с перезагрузкой страницы через HMR.
		// Перечисляем их явно, чтобы пребандл случился на старте dev-сервера.
		optimizeDeps: {
			include: [
				"@roman-cpp/nexus-ui-kit/markdown",
				"react-markdown",
				"remark-gfm",
				"@shikijs/rehype/core",
				"shiki/core",
				"shiki/engine/javascript",
				"@shikijs/themes/github-light",
				"@shikijs/themes/github-dark",
				"@shikijs/langs/typescript",
				"@shikijs/langs/tsx",
				"@shikijs/langs/css",
			],
		},
		server: {
			// gateway (nginx) пробрасывает исходный Host-заголовок клиента, а не
			// "localhost" — при заходе с другого устройства (LAN IP) Vite иначе
			// отклоняет запрос как DNS rebinding ("Blocked request...").
			allowedHosts: true,
			proxy: {
				"/api": {
					target: devProxyTarget,
					changeOrigin: true,
					secure: false,
					ws: true,
					configure: (proxy) => {
						proxy.on("proxyReq", (_, req) => {
							console.log("PROXY →", req.method, req.url);
						});
						proxy.on("proxyReqWs", (_, req) => {
							console.log("PROXY WS →", req.url);
						});
						proxy.on("error", (err, req) => {
							console.log(
								"PROXY ERROR:",
								err.message,
								(req as { url?: string }).url,
							);
						});
					},
				},
				//  Пускай будит для теста
				//  "/health": {
				//   target: devProxyTarget,
				//   changeOrigin: true,
				//   secure: false,
				//   ws: true,
				//   configure: (proxy) => {
				//     proxy.on("proxyReq", (_, req) => {
				//       console.log("PROXY →", req.method, req.url);
				//     });
				//     proxy.on("error", (err) => {
				//       console.log("PROXY ERROR:", err);
				//     });
				//   },
				// },
			},
		},
	};
});
