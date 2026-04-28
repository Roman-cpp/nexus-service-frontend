export interface EnvConfig {
  env: Env;
  service: {
    auth: string;
    nexus: string;
  };
  proxyTarget: {
    gateway: string;
  };
}

type Env = "production" | "development" | "local";
