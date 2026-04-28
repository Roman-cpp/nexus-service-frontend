export interface EnvConfig {
  env: Env;
  service: {
    gateway: string;
  };
  proxyTarget: {
    gateway: string;
  };
}

type Env = "production" | "development" | "local";
