import { create, type StateCreator } from "zustand";
import { devtools } from "zustand/middleware";
import { refreshTokenApi } from "../api/refresh-token-api";
import type { User } from "../model/user.type";

type SessionState = {
  user: User | null;
  isAuth: boolean;
  acessToken: string | null;

  isLoading: boolean;
};

type SessionActions = {
  fetchToken: () => void;
  refreshToken: () => void;
  setAuth: (user: User, acessToken: string) => void;
  setUser: (user: User) => void;
  setAccessToken: (acessToken: string) => void;
  setIsAuth: (isAuth: boolean) => void;
  clearSession: () => void;
};

export type SessionStore = SessionState & SessionActions;

const initialState: SessionState = {
  user: null,
  acessToken: null,
  isAuth: true,

  isLoading: false,
};

const createSessionSlice: StateCreator<SessionStore> = (set) => ({
  ...initialState,
  fetchToken: async () => {
    set({ isLoading: true });

    try {
      const res = await refreshTokenApi();

      set({ acessToken: res.data.accessToken, isAuth: true, isLoading: false });
    } catch {
      set({ acessToken: null, isAuth: false, isLoading: false });
    }
  },
  refreshToken: async () => {
    try {
      const res = await refreshTokenApi();

      set({ acessToken: res.data.accessToken });
    } catch {
      set({ acessToken: null, isAuth: false });
    }
  },
  setAuth: (user, acessToken) => {
    set({ user, acessToken, isAuth: true });
  },
  setUser: (user) => {
    set({ user, isAuth: true });
  },
  setAccessToken: (acessToken: string) => {
    set({ acessToken });
  },
  setIsAuth: (isAuth: boolean) => {
    set({isAuth})
  },
  clearSession: () => {
    set(initialState);
  },
});

export const useSessionStore = create<SessionStore>()(
  devtools(createSessionSlice, { name: "SessionStore" }),
);
