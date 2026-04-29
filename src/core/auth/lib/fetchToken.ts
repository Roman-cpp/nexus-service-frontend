import { useSessionStore } from "../store/useSessionStore";

export const fetchToken = () => useSessionStore.getState().fetchToken();
