import { create, type StateCreator } from "zustand";
import { devtools } from "zustand/middleware";
import { getMeApi } from "../api/get-me-api";
import type { User } from "../model/user.type";

type SessionState = {
	user: User | null;
	isAuth: boolean;

	isLoading: boolean;
};

type SessionActions = {
	loadSession: () => Promise<void>;
	setAuth: (user: User) => void;
	setUser: (user: User) => void;
	clearSession: () => void;
};

export type SessionStore = SessionState & SessionActions;

const initialState: SessionState = {
	user: null,
	isAuth: false,

	isLoading: false,
};

const createSessionSlice: StateCreator<SessionStore> = (set) => ({
	...initialState,
	loadSession: async () => {
		set({ isLoading: true });

		try {
			const res = await getMeApi();

			set({ user: res.data.user, isAuth: true, isLoading: false });
		} catch {
			set({ user: null, isAuth: false, isLoading: false });
		}
	},
	setAuth: (user) => {
		set({ user, isAuth: true });
	},
	setUser: (user) => {
		set({ user, isAuth: true });
	},
	clearSession: () => {
		set(initialState);
	},
});

export const useSessionStore = create<SessionStore>()(
	devtools(createSessionSlice, { name: "SessionStore" }),
);
