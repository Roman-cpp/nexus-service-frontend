import { useSessionStore } from "../store/useSessionStore";

export const clearSession = () => useSessionStore.getState().clearSession();
