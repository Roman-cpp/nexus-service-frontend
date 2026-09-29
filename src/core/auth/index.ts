export { axiosClientAuth } from "./api/axios-client-auth";
export { getMeApi } from "./api/get-me-api";
export { changeInitialPasswordApi, loginApi } from "./api/login-api";
export { logoutApi } from "./api/logout-api";
export { resendMfaApi, verifyMfaApi } from "./api/mfa-api";
export { forgotPasswordApi, resetPasswordApi } from "./api/password-reset-api";
export {
	approveQrLoginApi,
	completeQrLoginApi,
	openQrLoginEvents,
	rejectQrLoginApi,
	scanQrLoginApi,
	startQrLoginApi,
} from "./api/qr-login-api";
export { registerApi } from "./api/register-api";
export { resendCodeApi } from "./api/resend-code-api";
export {
	confirmTwoFactorApi,
	disableTwoFactorApi,
	enableTwoFactorApi,
} from "./api/two-factor-api";
export { verifyEmailApi } from "./api/verify-email-api";
export type { AuthErrorCode } from "./lib/auth-error";
export {
	authErrorCode,
	authErrorMessage,
	codeErrorMessage,
} from "./lib/auth-error";
export { clearSession } from "./lib/clearSession";
export { createApiClient } from "./lib/createApiClient";
export { isAuth } from "./lib/isAuth";
export { loadSession } from "./lib/loadSession";
export { useResendCountdown } from "./lib/useResendCountdown";
export type {
	CodeChallenge,
	LoginOutcome,
	QrLoginRequester,
	QrLoginStatus,
	QrLoginTicket,
} from "./model/auth.type";
export type { User, UserRole } from "./model/user.type";

// store
export { useSessionStore } from "./store/useSessionStore";

export {
	actionClearSession,
	actionSetAuth,
	actionSetUser,
} from "./store/useSessionStore.actions";

export {
	selectIsAuth,
	selectIsModerator,
	selectUser,
} from "./store/useSessionStore.selectors";
