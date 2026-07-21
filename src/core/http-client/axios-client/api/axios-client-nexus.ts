import { createApiClient } from "@/core/auth";
import { envConfig } from "@/shared/config";

export const axiosClientNexus = createApiClient(envConfig.service.nexus);
