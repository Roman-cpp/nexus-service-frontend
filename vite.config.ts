import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vite.dev/config/
export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd());
  const devProxyTarget = env.VITE_SERVICE_GATEWAY_DEV_PROXY_TARGET ?? "http://localhost:8080";

  return {
	plugins: [react()],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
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
              console.log("PROXY ERROR:", err.message, (req as { url?: string }).url);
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
  }
});
