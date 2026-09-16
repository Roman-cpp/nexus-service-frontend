import type { SessionStore } from "./useSessionStore";

export const actionClearSession = (state: SessionStore) => state.clearSession;

export const actionSetAuth = (state: SessionStore) => state.setAuth;

export const actionSetUser = (state: SessionStore) => state.setUser;
