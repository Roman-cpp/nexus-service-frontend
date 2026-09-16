import { type FormEvent, type ReactNode, useState } from "react";
import { codeErrorMessage } from "@/core/auth/lib/auth-error";
import { useResendCountdown } from "@/core/auth/lib/useResendCountdown";
import type { CodeChallenge } from "@/core/auth/model/auth.type";
import { CodeField } from "@/shared/ui-kit/controls";
import {
	AuthForm,
	AuthNotice,
	AuthSubmit,
	AuthTextButton,
} from "@/shared/ui-kit/layout";

const CODE_LENGTH = 6;

interface Props {
	/** Адрес, на который ушёл код. Показывается пользователю. */
	email: string;
	challenge: CodeChallenge;
	onChallengeChange: (challenge: CodeChallenge) => void;
	verify: (code: string) => Promise<void>;
	resend: () => Promise<CodeChallenge>;
	submitLabel: string;
	/** Действие под формой: «изменить адрес», «вернуться ко входу». */
	secondaryAction?: ReactNode;
}

/**
 * Шаг ввода одноразового кода. Одинаков для подтверждения почты при
 * регистрации и для второго фактора при входе — отличаются только
 * переданные verify/resend.
 */
export function CodeConfirmForm({
	email,
	challenge,
	onChallengeChange,
	verify,
	resend,
	submitLabel,
	secondaryAction,
}: Props) {
	const [code, setCode] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [resending, setResending] = useState(false);

	const resendIn = useResendCountdown(challenge.resendAfterAt);

	const submit = async (value: string) => {
		if (value.length !== CODE_LENGTH || submitting) return;

		setSubmitting(true);
		setError(null);
		try {
			await verify(value);
		} catch (err) {
			setError(codeErrorMessage(err));
			// Неверный код стирается: иначе пользователь правит одну цифру
			// в шести уже набранных и легко тратит остаток попыток.
			setCode("");
		} finally {
			setSubmitting(false);
		}
	};

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();
		void submit(code);
	};

	const handleResend = async () => {
		setResending(true);
		setError(null);
		try {
			onChallengeChange(await resend());
			setCode("");
		} catch (err) {
			setError(codeErrorMessage(err));
		} finally {
			setResending(false);
		}
	};

	return (
		<>
			<AuthForm onSubmit={handleSubmit}>
				<AuthNotice>
					Код отправлен на <strong>{email}</strong>. Он действует ограниченное
					время — введите его ниже.
				</AuthNotice>

				<CodeField
					label="Код из письма"
					value={code}
					onChange={setCode}
					// Отправляем сразу по последней цифре: жать «Подтвердить»
					// после полностью набранного кода — лишний шаг.
					onComplete={submit}
					length={CODE_LENGTH}
					disabled={submitting}
					error={error}
					autoFocus
				/>

				<AuthSubmit loading={submitting} disabled={code.length !== CODE_LENGTH}>
					{submitLabel}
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

			{secondaryAction}
		</>
	);
}
