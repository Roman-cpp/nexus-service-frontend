import { useSessionStore } from "../store/useSessionStore";

export const isAuth = (): boolean => useSessionStore.getState().isAuth;
