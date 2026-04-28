import { axiosClientCentralManager } from "@/core/http-client";

export async function logoutApi(): Promise<void> {
  await axiosClientCentralManager.post(`/auth/logout`);
}
