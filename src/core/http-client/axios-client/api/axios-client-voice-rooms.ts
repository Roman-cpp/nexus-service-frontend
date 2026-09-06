import { createApiClient } from "@/core/auth";
import { envConfig } from "@/shared/config";

export const axiosClientVoiceRooms = createApiClient(
	envConfig.service.voiceRooms,
);
