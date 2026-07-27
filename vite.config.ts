import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd());
	const devProxyTarget =
		env.VITE_SERVICE_GATEWAY_DEV_PROXY_TARGET ?? "http://localhost:8080";

	return {
		plugins: [react()],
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
