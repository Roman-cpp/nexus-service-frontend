import type { User } from "../model/user.type";
import { useSessionStore } from "../store/useSessionStore";

export const setUser = (user: User) => useSessionStore.getState().setUser(user);
