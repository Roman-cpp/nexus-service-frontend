import { registerSW } from "virtual:pwa-register";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Порядок значим: сначала токены, затем стили компонентов, и только
// потом стили приложения — чтобы ему было что переопределять.
import "@roman-cpp/nexus-ui-kit/tokens.css";
import "@roman-cpp/nexus-ui-kit/styles.css";
import "./styles/index.css";
import App from "./App.tsx";
import { resetCacheOnSessionChange } from "./providers/resetCacheOnSessionChange";

// Регистрация service worker. При registerType: "autoUpdate" эта связка
// (virtual:pwa-register + workbox-window) сама перезагружает страницу, когда
// новый SW перехватил управление, — без неё вкладка остаётся на старом
// index.html из прекеша и показывает стили прошлой сборки до ручного F5.
// immediate: true — не ждём события load, регистрируем сразу.
registerSW({ immediate: true });

resetCacheOnSessionChange();

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<App />
	</StrictMode>,
);
