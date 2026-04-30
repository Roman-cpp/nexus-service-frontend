import { useSessionStore } from "../store/useSessionStore";

export const getToken = (): string | null =>
	useSessionStore.getState().acessToken;
