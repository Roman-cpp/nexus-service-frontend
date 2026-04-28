import { useSessionStore } from "../store/useSessionStore";

export const refreshToken = () => useSessionStore.getState().refreshToken();
