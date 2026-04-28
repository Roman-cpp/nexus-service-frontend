import type { EnvConfig } from "../model/env-type";

export const envConfig: EnvConfig = {
  env: import.meta.env.VITE_ENV,
  service: {
    gateway: import.meta.env.VITE_SERVICE_GATEWAY,
  },
  proxyTarget: {
    gateway: import.meta.env.VITE_SERVICE_GATEWAY_DEV_PROXY_TARGET,
  },
};
