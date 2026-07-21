import { axiosClientAuth } from "./axios-client-auth";

// Ответ — {"data":{"message":"ok"}}, новые access/refresh токены
// приходят только через Set-Cookie, в теле их нет.
export async function refreshTokenApi(): Promise<void> {
	await axiosClientAuth.post(`/auth/refresh`);
}
