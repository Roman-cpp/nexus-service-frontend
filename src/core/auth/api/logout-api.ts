import { axiosClientAuth } from "./axios-client-auth";

export async function logoutApi(): Promise<void> {
  await axiosClientAuth.post(`/auth/logout`);
}
