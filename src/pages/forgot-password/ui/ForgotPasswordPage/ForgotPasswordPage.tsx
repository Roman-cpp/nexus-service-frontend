import { CodeField } from "@roman-cpp/nexus-ui-kit";
import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
	type AuthErrorCode,
	authErrorCode,
	type CodeChallenge,
	codeErrorMessage,
	forgotPasswordApi,
	resetPasswordApi,
	useResendCountdown,
} from "@/core/auth";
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
import s from "./ForgotPasswordPage.module.css";

const CODE_LENGTH = 6;

/** Ошибки, которые относятся к коду, а не к паролю: их показываем у поля кода. */
const CODE_ERRORS: AuthErrorCode[] = [
	"invalid_code",
	"code_expired",
	"too_many_attempts",
];

/**
 * Что передаём экрану входа после успешного сброса. Импортировать тип
 * соседней странице нельзя (FSD), поэтому LoginPage читает те же поля сам.
 */
interface PasswordResetLoginState {
	email: string;
	notice: string;
}

/**
 * Сброс пароля в два шага: адрес → код из письма вместе с новым паролем.
 * Отдельного эндпоинта проверки кода у бэкенда нет — код и пароль уходят
 * одним запросом, поэтому оба поля на одном экране.
 *
 * Сессию сброс не открывает (иначе он обходил бы второй фактор), так что
 * в конце пользователь попадает на вход с уже заполненным адресом.
 */
export function ForgotPasswordPage() {
	const [email, setEmail] = useState("");
	const [challenge, setChallenge] = useState<CodeChallenge | null>(null);

	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const handleRequest = async (event: FormEvent) => {
		event.preventDefault();
		setSubmitting(true);
		setError(null);

		try {
			setChallenge((await forgotPasswordApi(email)).data);
		} catch (err) {
			setError(
				authErrorCode(err) === "mail_delivery_failed"
					? codeErrorMessage(err)
					: "Не удалось отправить код. Попробуйте ещё раз.",
			);
		} finally {
			setSubmitting(false);
		}
	};

	const footer = (
		<>
			Вспомнили пароль?{" "}
			<Link className={s.link} to="/login">
				Войти
			</Link>
		</>
	);

	if (challenge) {
		return (
			<AuthShell
				title="Новый пароль"
				subtitle="Введите код из письма и придумайте новый пароль"
				footer={footer}
			>
				<ResetForm
					email={email}
					challenge={challenge}
					onChallengeChange={setChallenge}
				/>
				<div className={s.secondary}>
					<AuthTextButton onClick={() => setChallenge(null)}>
						Указать другой адрес
					</AuthTextButton>
				</div>
			</AuthShell>
		);
	}

	return (
		<AuthShell
			title="Восстановление пароля"
			subtitle="Укажите почту аккаунта — пришлём на неё код для сброса пароля"
			footer={footer}
		>
			<AuthForm onSubmit={handleRequest}>
				<AuthTextField
					label="Электронная почта"
					icon={<MailIcon />}
					type="email"
					placeholder="you@company.com"
					autoComplete="email"
					value={email}
					onChange={(event) => setEmail(event.target.value)}
					required
					autoFocus
				/>

				<AuthError>{error}</AuthError>

				<AuthSubmit loading={submitting}>Получить код</AuthSubmit>
			</AuthForm>
		</AuthShell>
	);
}

interface ResetFormProps {
	email: string;
	challenge: CodeChallenge;
	onChallengeChange: (challenge: CodeChallenge) => void;
}

function ResetForm({ email, challenge, onChallengeChange }: ResetFormProps) {
	const [code, setCode] = useState("");
	const [password, setPassword] = useState("");

	const [codeError, setCodeError] = useState<string | null>(null);
	const [formError, setFormError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [resending, setResending] = useState(false);

	const resendIn = useResendCountdown(challenge.resendAfterAt);
	const navigate = useNavigate();

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();
		if (code.length !== CODE_LENGTH) return;

		setSubmitting(true);
		setCodeError(null);
		setFormError(null);

		try {
			await resetPasswordApi({ email, code, password });

			const state: PasswordResetLoginState = {
				email,
				notice: "Пароль изменён. Войдите с новым паролем.",
			};
			navigate("/login", { replace: true, state });
		} catch (err) {
			if (CODE_ERRORS.includes(authErrorCode(err))) {
				setCodeError(codeErrorMessage(err));
				// Как и в CodeConfirmForm: неверный код стирается целиком,
				// пароль остаётся — перенабирать его незачем.
				setCode("");
			} else {
				setFormError(codeErrorMessage(err));
			}
		} finally {
			setSubmitting(false);
		}
	};

	const handleResend = async () => {
		setResending(true);
		setCodeError(null);
		setFormError(null);
		try {
			onChallengeChange((await forgotPasswordApi(email)).data);
			setCode("");
		} catch (err) {
			setFormError(codeErrorMessage(err));
		} finally {
			setResending(false);
		}
	};

	return (
		<AuthForm onSubmit={handleSubmit}>
			<AuthNotice>
				Если аккаунт с адресом <strong>{email}</strong> существует, мы отправили
				на него код. Он действует ограниченное время.
			</AuthNotice>

			<CodeField
				label="Код из письма"
				value={code}
				onChange={setCode}
				length={CODE_LENGTH}
				disabled={submitting}
				error={codeError}
				autoFocus
			/>

			<AuthPasswordField
				label="Новый пароль"
				placeholder="Минимум 8 символов"
				autoComplete="new-password"
				// Те же границы, что в валидации бэкенда (max=72 — предел bcrypt).
				minLength={8}
				maxLength={72}
				value={password}
				onChange={(event) => setPassword(event.target.value)}
				required
			/>

			<AuthError>{formError}</AuthError>

			<AuthSubmit loading={submitting} disabled={code.length !== CODE_LENGTH}>
				Сменить пароль
			</AuthSubmit>

			<AuthTextButton
				onClick={handleResend}
				disabled={resending || resendIn > 0}
			>
				{resendIn > 0
					? `Отправить код ещё раз через ${resendIn} с`
					: "Отправить код ещё раз"}
			</AuthTextButton>
		</AuthForm>
	);
}
