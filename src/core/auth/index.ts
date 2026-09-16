export { getMeApi } from "./api/get-me-api";
export { loginApi } from "./api/login-api";
export { logoutApi } from "./api/logout-api";
export { resendMfaApi, verifyMfaApi } from "./api/mfa-api";
export { registerApi } from "./api/register-api";
export { resendCodeApi } from "./api/resend-code-api";
export {
	confirmTwoFactorApi,
	disableTwoFactorApi,
	enableTwoFactorApi,
} from "./api/two-factor-api";
export { verifyEmailApi } from "./api/verify-email-api";

export { authErrorCode, authErrorMessage } from "./lib/auth-error";
export { clearSession } from "./lib/clearSession";
export { createApiClient } from "./lib/createApiClient";
export { isAuth } from "./lib/isAuth";
export { loadSession } from "./lib/loadSession";
export { useResendCountdown } from "./lib/useResendCountdown";

export type { CodeChallenge, LoginOutcome } from "./model/auth.type";
export type { User } from "./model/user.type";

// store
export { useSessionStore } from "./store/useSessionStore";

export {
	actionClearSession,
	actionSetAuth,
	actionSetUser,
} from "./store/useSessionStore.actions";

export { selectIsAuth, selectUser } from "./store/useSessionStore.selectors";
