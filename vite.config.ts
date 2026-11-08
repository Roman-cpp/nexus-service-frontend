import react from "@vitejs/plugin-react";
import fs from "fs";
import path from "path";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/**
 * Данные pdf.js, которые он догружает сам по ходу чтения: cMaps (шрифты
 * CJK и часть кириллических PDF), стандартные шрифты (для PDF без
 * встроенных) и wasm-декодеры (JBIG2 и JPEG 2000 — почти все сканы книг).
 * В бандл они не попадают — это файлы, а не модули. Отдаются из
 * /pdfjs/<версия>/: версия в пути, потому что nginx фронтенда кеширует
 * .wasm и .ttf как immutable, и новая версия pdf.js должна получить новый
 * адрес. Тот же путь собирает shared/lib/pdf из pdfjs.version.
 */
const PDFJS_DIRS = ["cmaps", "standard_fonts", "wasm", "iccs"];

function pdfjsAssets(): Plugin {
	const root = path.resolve(__dirname, "node_modules/pdfjs-dist");
	const version: string = JSON.parse(
		fs.readFileSync(path.join(root, "package.json"), "utf8"),
	).version;
	const base = `pdfjs/${version}`;

	return {
		name: "pdfjs-assets",
		configureServer(server) {
			server.middlewares.use(`/${base}/`, (req, res, next) => {
				const rel = decodeURIComponent((req.url ?? "").split("?")[0]);
				const file = path.join(root, rel);
				const dir = rel.split("/").filter(Boolean)[0];
				if (
					!PDFJS_DIRS.includes(dir) ||
					!file.startsWith(root + path.sep) ||
					!fs.existsSync(file)
				) {
					next();
					return;
				}
				if (file.endsWith(".wasm"))
					res.setHeader("Content-Type", "application/wasm");
				fs.createReadStream(file).pipe(res);
			});
		},
		generateBundle() {
			for (const dir of PDFJS_DIRS) {
				for (const name of fs.readdirSync(path.join(root, dir))) {
					if (name.startsWith("LICENSE")) continue;
					this.emitFile({
						type: "asset",
						fileName: `${base}/${dir}/${name}`,
						source: fs.readFileSync(path.join(root, dir, name)),
					});
				}
			}
		},
	};
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd());
	const devProxyTarget =
		env.VITE_SERVICE_GATEWAY_DEV_PROXY_TARGET ?? "http://localhost:8080";

	return {
		plugins: [
			react(),
			pdfjsAssets(),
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
					// Данные pdf.js нужны только читалке, и то не все: в прекеш
					// каждой установки их не тянем. Воркер pdf.js (~1,3 МБ) —
					// тоже: он грузится при первом открытии книги.
					globIgnores: ["pdfjs/**", "**/pdf.worker*"],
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
