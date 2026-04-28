import { useSessionStore } from "../store/useSessionStore";

export function logSessionState() {
  console.log("[SessionStore]", useSessionStore.getState());
}
