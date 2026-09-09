import type { EnvConfig } from "../model/env-type";

export const envConfig: EnvConfig = {
	env: import.meta.env.VITE_ENV,
	service: {
		auth: import.meta.env.VITE_SERVICE_AUTH,
		nexus: import.meta.env.VITE_SERVICE_NEXUS,
		voiceRooms: import.meta.env.VITE_SERVICE_VOICE_ROOMS,
	},
	proxyTarget: {
		gateway: import.meta.env.VITE_SERVICE_GATEWAY_DEV_PROXY_TARGET,
	},
};
