import { type FormEvent, type ReactNode, useState } from "react";
import {
	confirmTwoFactorApi,
	disableTwoFactorApi,
	enableTwoFactorApi,
} from "@/core/auth/api/two-factor-api";
import { codeErrorMessage } from "@/core/auth/lib/auth-error";
import { useResendCountdown } from "@/core/auth/lib/useResendCountdown";
import type { CodeChallenge } from "@/core/auth/model/auth.type";
import type { User } from "@/core/auth/model/user.type";
import { CodeField } from "@/shared/ui-kit/controls";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./TwoFactorSettings.module.css";

const CODE_LENGTH = 6;

interface Props {
	user: User;
	onUserChange: (user: User) => void;
	/** Класс кнопки задаёт страница — карточка профиля стилизует ряды сама. */
	buttonClassName?: string;
}

/**
 * Управление вторым фактором в профиле.
 *
 * Включение идёт в два шага: пароль (защита от перехваченной сессии) и код
 * из письма (проверка, что ящик действительно доступен — иначе пользователь
 * запрёт себя сам). Отключение требует только пароль.
 */
export function TwoFactorSettings({
	user,
	onUserChange,
	buttonClassName,
}: Props) {
	const [dialog, setDialog] = useState<"enable" | "disable" | null>(null);

	const close = () => setDialog(null);
	const finish = (next: User) => {
		onUserChange(next);
		close();
	};

	return (
		<>
			<button
				type="button"
				className={buttonClassName}
				onClick={() => setDialog(user.twoFactorEnabled ? "disable" : "enable")}
			>
				{user.twoFactorEnabled ? "Отключить" : "Включить"}
			</button>

			{dialog === "enable" && <EnableDialog onClose={close} onDone={finish} />}
			{dialog === "disable" && (
				<DisableDialog onClose={close} onDone={finish} />
			)}
		</>
	);
}

interface DialogProps {
	onClose: () => void;
	onDone: (user: User) => void;
}

/**
 * Пароль и код живут в состоянии одного диалога: повторная отправка кода —
 * это тот же запрос /2fa/enable, и без пароля под рукой её было бы не
 * сделать, не спрашивая пароль заново.
 */
function EnableDialog({ onClose, onDone }: DialogProps) {
	const [password, setPassword] = useState("");
	const [challenge, setChallenge] = useState<CodeChallenge | null>(null);
	const [code, setCode] = useState("");

	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	const resendIn = useResendCountdown(challenge?.resendAfterAt ?? null);

	const run = async (action: () => Promise<void>) => {
		setPending(true);
		setError(null);
		try {
			await action();
		} catch (err) {
			setError(codeErrorMessage(err));
		} finally {
			setPending(false);
		}
	};

	const requestCode = () =>
		run(async () => {
			setChallenge((await enableTwoFactorApi(password)).data);
			setCode("");
		});

	const confirm = (value: string) =>
		run(async () => {
			try {
				onDone((await confirmTwoFactorApi(value)).data);
			} catch (err) {
				// Неверный код стираем: иначе правка одной цифры в шести
				// набранных быстро съедает остаток попыток.
				setCode("");
				throw err;
			}
		});

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();
		if (!challenge) {
			void requestCode();
			return;
		}
		if (code.length === CODE_LENGTH) void confirm(code);
	};

	return (
		<TwoFactorDialog
			title="Включить подтверждение входа"
			pending={pending}
			onClose={onClose}
			onSubmit={handleSubmit}
			submitLabel={challenge ? "Включить" : "Продолжить"}
			submitDisabled={
				challenge ? code.length !== CODE_LENGTH : password.length === 0
			}
			error={challenge ? null : error}
		>
			{challenge ? (
				<>
					<p className={s.text}>
						Мы отправили код на <strong>подтверждённый адрес</strong> вашего
						аккаунта. Введите его, чтобы включить подтверждение входа.
					</p>

					<CodeField
						value={code}
						onChange={setCode}
						// Подтверждаем по последней цифре — отдельное нажатие
						// кнопки после набранного кода лишнее.
						onComplete={confirm}
						length={CODE_LENGTH}
						disabled={pending}
						error={error}
						autoFocus
					/>

					<button
						type="button"
						className={s.textBtn}
						onClick={requestCode}
						disabled={pending || resendIn > 0}
					>
						{resendIn > 0
							? `Отправить код ещё раз через ${resendIn} с`
							: "Отправить код ещё раз"}
					</button>
				</>
			) : (
				<>
					<p className={s.text}>
						После включения при каждом входе нужно будет вводить код из письма.
						Подтвердите действие паролем.
					</p>
					<PasswordInput
						value={password}
						onChange={setPassword}
						disabled={pending}
					/>
				</>
			)}
		</TwoFactorDialog>
	);
}

function DisableDialog({ onClose, onDone }: DialogProps) {
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();
		setPending(true);
		setError(null);
		try {
			onDone((await disableTwoFactorApi(password)).data);
		} catch (err) {
			setError(codeErrorMessage(err));
		} finally {
			setPending(false);
		}
	};

	return (
		<TwoFactorDialog
			title="Отключить подтверждение входа"
			pending={pending}
			onClose={onClose}
			onSubmit={handleSubmit}
			submitLabel="Отключить"
			submitDisabled={password.length === 0}
			danger
			error={error}
		>
			<p className={s.text}>
				Вход снова будет защищён только паролем. Подтвердите действие паролем.
			</p>
			<PasswordInput
				value={password}
				onChange={setPassword}
				disabled={pending}
			/>
		</TwoFactorDialog>
	);
}

function PasswordInput({
	value,
	onChange,
	disabled,
}: {
	value: string;
	onChange: (value: string) => void;
	disabled: boolean;
}) {
	return (
		<label className={s.field}>
			<span className={s.label}>Пароль</span>
			<input
				className={s.input}
				type="password"
				autoComplete="current-password"
				value={value}
				onChange={(event) => onChange(event.target.value)}
				disabled={disabled}
				// biome-ignore lint/a11y/noAutofocus: единственное поле модального окна
				autoFocus
				required
			/>
		</label>
	);
}

interface ShellProps {
	title: string;
	children: ReactNode;
	error: string | null;
	pending: boolean;
	submitLabel: string;
	submitDisabled: boolean;
	/** Отключение второго фактора ослабляет защиту — красная кнопка. */
	danger?: boolean;
	onSubmit: (event: FormEvent) => void;
	onClose: () => void;
}

function TwoFactorDialog({
	title,
	children,
	error,
	pending,
	submitLabel,
	submitDisabled,
	danger,
	onSubmit,
	onClose,
}: ShellProps) {
	return (
		// Пока запрос в полёте окно не закрываем: иначе непонятно,
		// применилась настройка или нет.
		<Dialog.Root open onOpenChange={() => !pending && onClose()} width={420}>
			<Dialog.Header>
				<Dialog.Title>{title}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<form onSubmit={onSubmit}>
				<Dialog.Body className={s.body}>
					{children}
					{error && (
						<p className={s.error} role="alert">
							{error}
						</p>
					)}
				</Dialog.Body>

				<Dialog.Footer>
					<Dialog.BtnCancel onClick={onClose} disabled={pending}>
						Отмена
					</Dialog.BtnCancel>
					{danger ? (
						<Dialog.BtnDanger
							type="submit"
							disabled={pending || submitDisabled}
						>
							{pending ? "Проверяем…" : submitLabel}
						</Dialog.BtnDanger>
					) : (
						<Dialog.BtnPrimary
							type="submit"
							disabled={pending || submitDisabled}
						>
							{pending ? "Проверяем…" : submitLabel}
						</Dialog.BtnPrimary>
					)}
				</Dialog.Footer>
			</form>
		</Dialog.Root>
	);
}
