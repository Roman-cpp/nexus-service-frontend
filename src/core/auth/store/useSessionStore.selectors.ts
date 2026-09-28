import type { User } from "../model/user.type";
import type { SessionStore } from "./useSessionStore";

export const selectUser = (store: SessionStore): User | null => store.user;

export const selectIsAuth = (store: SessionStore) => store.isAuth;

export const selectIsModerator = (store: SessionStore): boolean =>
	store.user?.role === "moderator";
