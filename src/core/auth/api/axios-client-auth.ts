import { envConfig } from "@/shared/config";
import { createApiClient } from "../lib/createApiClient";

export const axiosClientAuth = createApiClient(envConfig.service.auth);
