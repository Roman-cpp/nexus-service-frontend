export interface EnvConfig {
	env: Env;
	service: {
		auth: string;
		nexus: string;
		voiceRooms: string;
	};
	proxyTarget: {
		gateway: string;
	};
}

type Env = "production" | "development" | "local";
