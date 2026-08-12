import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "./styles/index.css";
import App from "./App.tsx";

// Регистрация service worker. При registerType: "autoUpdate" эта связка
// (virtual:pwa-register + workbox-window) сама перезагружает страницу, когда
// новый SW перехватил управление, — без неё вкладка остаётся на старом
// index.html из прекеша и показывает стили прошлой сборки до ручного F5.
// immediate: true — не ждём события load, регистрируем сразу.
registerSW({ immediate: true });

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<App />
	</StrictMode>,
);
