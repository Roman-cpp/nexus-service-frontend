import { useSessionStore } from "../store/useSessionStore";

// React Router запускает loader'ы родителя и ребёнка параллельно: без
// single-flight authLoader и moderatorLoader на одном переходе слали бы
// два запроса /auth/me.
let inFlight: Promise<void> | null = null;

export const loadSession = (): Promise<void> => {
	inFlight ??= useSessionStore
		.getState()
		.loadSession()
		.finally(() => {
			inFlight = null;
		});
	return inFlight;
};
