import { useSessionStore } from "../store/useSessionStore";

export const loadSession = () => useSessionStore.getState().loadSession();
