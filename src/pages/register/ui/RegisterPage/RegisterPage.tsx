import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router";
import { registerApi } from "@/core/auth/api/register-api";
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
	AuthPasswordField,
	AuthShell,
	AuthSubmit,
	AuthTextButton,
	AuthTextField,
	MailIcon,
	UserIcon,
} from "@/shared/ui-kit/layout";
import s from "./RegisterPage.module.css";

const FORM_ERRORS: Record<string, string> = {
	email_taken: "Этот адрес уже зарегистрирован. Попробуйте войти.",
	validation_failed: "Проверьте правильность заполнения полей.",
	resend_too_soon:
		"Код на этот адрес уже отправлен. Проверьте почту или попробуйте позже.",
	mail_delivery_failed:
		"Не удалось отправить письмо с кодом. Попробуйте ещё раз через минуту.",
};

/**
 * Регистрация в два шага: данные аккаунта → код из письма. Сессия
 * открывается только после подтверждения адреса, поэтому пользователь
 * попадает в приложение прямо отсюда, без отдельного входа.
 */
export function RegisterPage() {
	const [challenge, setChallenge] = useState<CodeChallenge | null>(null);

	const [lastName, setLastName] = useState("");
	const [firstName, setFirstName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");

	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const setAuth = useSessionStore(actionSetAuth);
	const navigate = useNavigate();

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();
		setSubmitting(true);
		setError(null);

		try {
			const result = await registerApi({
				lastName,
				firstName,
				email,
				password,
			});
			setChallenge(result.data);
		} catch (err) {
			setError(
				FORM_ERRORS[authErrorCode(err)] ??
					"Не удалось зарегистрироваться. Попробуйте ещё раз.",
			);
		} finally {
			setSubmitting(false);
		}
	};

	const handleVerify = async (code: string) => {
		const result = await verifyEmailApi(email, code);
		setAuth(result.data);
		navigate("/", { replace: true });
	};

	if (challenge) {
		return (
			<AuthShell
				title="Подтвердите почту"
				subtitle="Остался один шаг — введите код, который мы отправили на вашу почту"
				footer={
					<>
						Уже есть аккаунт?{" "}
						<Link className={s.link} to="/login">
							Войти
						</Link>
					</>
				}
			>
				<CodeConfirmForm
					email={email}
					challenge={challenge}
					onChallengeChange={setChallenge}
					verify={handleVerify}
					resend={async () => (await resendCodeApi(email)).data}
					submitLabel="Подтвердить и войти"
					secondaryAction={
						<div className={s.secondary}>
							<AuthTextButton onClick={() => setChallenge(null)}>
								Указать другой адрес
							</AuthTextButton>
						</div>
					}
				/>
			</AuthShell>
		);
	}

	return (
		<AuthShell
			title="Создание аккаунта"
			subtitle="Заполните данные — на почту придёт код подтверждения"
			footer={
				<>
					Уже есть аккаунт?{" "}
					<Link className={s.link} to="/login">
						Войти
					</Link>
				</>
			}
		>
			<AuthForm onSubmit={handleSubmit}>
				<div className={s.nameRow}>
					<AuthTextField
						label="Фамилия"
						icon={<UserIcon />}
						placeholder="Иванов"
						autoComplete="family-name"
						value={lastName}
						onChange={(event) => setLastName(event.target.value)}
						required
					/>
					<AuthTextField
						label="Имя"
						placeholder="Иван"
						autoComplete="given-name"
						value={firstName}
						onChange={(event) => setFirstName(event.target.value)}
						required
					/>
				</div>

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
					placeholder="Минимум 8 символов"
					autoComplete="new-password"
					// minLength здесь тот же, что и в валидации бэкенда:
					// браузер отсечёт заведомо короткий пароль до запроса.
					minLength={8}
					maxLength={72}
					value={password}
					onChange={(event) => setPassword(event.target.value)}
					required
				/>

				<AuthError>{error}</AuthError>

				<AuthSubmit loading={submitting}>Создать аккаунт</AuthSubmit>
			</AuthForm>
		</AuthShell>
	);
}
