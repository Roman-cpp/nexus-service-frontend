import type { User } from "../model/user.type";
import { useSessionStore } from "../store/useSessionStore";

export const getUser = (): User | null => useSessionStore.getState().user;
