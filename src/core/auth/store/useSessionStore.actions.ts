import type { SessionStore } from "./useSessionStore";

export const actionSetAccessToken = (state: SessionStore) =>
	state.setAccessToken;

export const actionSetUser = (state: SessionStore) => state.setUser;

export const actionClearSession = (state: SessionStore) => state.clearSession;

export const actionSetAuth = (state: SessionStore) => state.setAuth;

export const actionSetIsAuth = (state: SessionStore) => state.setIsAuth;
