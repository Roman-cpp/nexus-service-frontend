import { type FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { loginApi } from "@/core/auth/api/login-api";
import { resendMfaApi, verifyMfaApi } from "@/core/auth/api/mfa-api";
import { resendCodeApi } from "@/core/auth/api/resend-code-api";
import { verifyEmailApi } from "@/core/auth/api/verify-email-api";
import { authErrorCode } from "@/core/auth/lib/auth-error";
import type { CodeChallenge } from "@/core/auth/model/auth.type";
import { useSessionStore } from "@/core/auth/store/useSessionStore";
import { actionSetAuth } from "@/core/auth/store/useSessionStore.actions";
import { CodeConfirmForm } from "@/features/auth/confirm-code";
import {
	AuthError,
	AuthForm,
	AuthNotice,
	AuthPasswordField,
	AuthShell,
	AuthSubmit,
	AuthTextButton,
	AuthTextField,
	MailIcon,
} from "@/shared/ui-kit/layout";
import s from "./LoginPage.module.css";

/** Куда попадает пользователь после успешного входа. */
const AFTER_LOGIN = "/files";

/**
 * Какой код подтверждения сейчас ждём. Второй фактор и подтверждение почты
 * выглядят на экране одинаково, но подтверждаются разными эндпоинтами.
 */
type PendingStep =
	| { kind: "mfa"; challenge: CodeChallenge }
	| { kind: "verify-email"; challenge: CodeChallenge };

/**
 * То, что кладёт в state навигации страница сброса пароля: адрес, чтобы не
 * набирать его заново, и сообщение об успехе. Читаем по полям, а не по типу
 * той страницы — соседние слайсы друг от друга не импортируют.
 */
function readLoginState(state: unknown): { email?: string; notice?: string } {
	if (!state || typeof state !== "object") return {};
	const { email, notice } = state as Record<string, unknown>;
	return {
		email: typeof email === "string" ? email : undefined,
		notice: typeof notice === "string" ? notice : undefined,
	};
}

export function LoginPage() {
	const location = useLocation();
	const [initial] = useState(() => readLoginState(location.state));

	const [email, setEmail] = useState(initial.email ?? "");
	const [password, setPassword] = useState("");
	const [pending, setPending] = useState<PendingStep | null>(null);

	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const setAuth = useSessionStore(actionSetAuth);
	const navigate = useNavigate();

	const finish = (user: Parameters<typeof setAuth>[0]) => {
		setAuth(user);
		navigate(AFTER_LOGIN, { replace: true });
	};

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();
		setSubmitting(true);
		setError(null);

		try {
			const result = await loginApi({ email, password });

			if (result.data.mfaRequired) {
				setPending({ kind: "mfa", challenge: result.data.challenge });
				return;
			}
			finish(result.data.user);
		} catch (err) {
			const code = authErrorCode(err);

			// Незавершённая регистрация — не тупик: сразу переводим на ввод
			// кода. Повторный запрос внутри кулдауна письмо не шлёт, а просто
			// возвращает сроки уже действующего кода.
			if (code === "email_not_verified") {
				try {
					const challenge = await resendCodeApi(email);
					setPending({ kind: "verify-email", challenge: challenge.data });
					return;
				} catch {
					setError("Адрес не подтверждён, а отправить код не удалось.");
					return;
				}
			}

			setError(
				code === "invalid_credentials"
					? "Неверный email или пароль"
					: "Не удалось войти. Попробуйте ещё раз.",
			);
		} finally {
			setSubmitting(false);
		}
	};

	const handleVerify = async (code: string) => {
		if (!pending) return;

		const result =
			pending.kind === "mfa"
				? await verifyMfaApi(code)
				: await verifyEmailApi(email, code);

		finish(result.data);
	};

	const handleResend = async () => {
		if (!pending) throw new Error("auth: resend without a pending step");

		const result =
			pending.kind === "mfa"
				? await resendMfaApi()
				: await resendCodeApi(email);

		return result.data;
	};

	if (pending) {
		const isMfa = pending.kind === "mfa";

		return (
			<AuthShell
				title={isMfa ? "Подтвердите вход" : "Подтвердите почту"}
				subtitle={
					isMfa
						? "У вас включено подтверждение входа — введите код из письма"
						: "Регистрация не была завершена — введите код из письма"
				}
			>
				<CodeConfirmForm
					email={email}
					challenge={pending.challenge}
					onChallengeChange={(challenge) =>
						setPending({ ...pending, challenge })
					}
					verify={handleVerify}
					resend={handleResend}
					submitLabel="Войти"
					secondaryAction={
						<div className={s.secondary}>
							<AuthTextButton
								onClick={() => {
									setPending(null);
									setPassword("");
								}}
							>
								Войти под другим аккаунтом
							</AuthTextButton>
						</div>
					}
				/>
			</AuthShell>
		);
	}

	return (
		<AuthShell
			title="Вход в аккаунт"
			subtitle="Введите данные для доступа к платформе"
			footer={
				<>
					Нет аккаунта?{" "}
					<Link className={s.link} to="/register">
						Создать
					</Link>
				</>
			}
		>
			<AuthForm onSubmit={handleSubmit}>
				{initial.notice && !error && <AuthNotice>{initial.notice}</AuthNotice>}

				<AuthTextField
					label="Электронная почта"
					icon={<MailIcon />}
					type="email"
					placeholder="you@company.com"
					autoComplete="email"
					value={email}
					onChange={(event) => setEmail(event.target.value)}
					required
				/>

				<AuthPasswordField
					label="Пароль"
					labelAction={
						<Link className={s.link} to="/forgot-password">
							Забыли пароль?
						</Link>
					}
					placeholder="••••••••"
					autoComplete="current-password"
					value={password}
					onChange={(event) => setPassword(event.target.value)}
					required
				/>

				<AuthError>{error}</AuthError>

				<AuthSubmit loading={submitting}>Войти</AuthSubmit>
			</AuthForm>
		</AuthShell>
	);
}
