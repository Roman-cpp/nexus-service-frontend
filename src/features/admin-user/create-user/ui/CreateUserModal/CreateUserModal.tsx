import {
	Dialog,
	SelectField,
	type SelectOption,
	TextField,
} from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { authErrorCode, authErrorMessage, type UserRole } from "@/core/auth";
import {
	type CreateAdminUserDTO,
	type CreatedAdminUser,
	USER_ROLE_LABEL,
} from "@/entities/admin-user";
import s from "./CreateUserModal.module.css";

const ROLE_OPTIONS: SelectOption<UserRole>[] = [
	{ value: "user", label: USER_ROLE_LABEL.user },
	{ value: "moderator", label: USER_ROLE_LABEL.moderator },
];

interface Props {
	open: boolean;
	isPending?: boolean;
	/** Бросает при ошибке — текст ошибки диалог покажет сам. */
	onSubmit: (dto: CreateAdminUserDTO) => Promise<CreatedAdminUser>;
	onClose: () => void;
}

/**
 * Заведение аккаунта модератором. Два шага в одном диалоге: форма, затем
 * выданный временный пароль. Пароль показывается только здесь — закрыл
 * диалог, и получить его снова нельзя, поэтому он не уходит в тост.
 *
 * Обёртка монтирует диалог только на время показа: так форма начинается
 * пустой при каждом открытии, без сбрасывающего эффекта.
 */
export function CreateUserModal({ open, ...rest }: Props) {
	if (!open) return null;
	return <CreateUserDialog {...rest} />;
}

function CreateUserDialog({
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [email, setEmail] = useState("");
	const [lastName, setLastName] = useState("");
	const [firstName, setFirstName] = useState("");
	const [patronymic, setPatronymic] = useState("");
	const [role, setRole] = useState<UserRole>("user");

	const [error, setError] = useState<string | null>(null);
	const [created, setCreated] = useState<CreatedAdminUser | null>(null);

	const canSubmit =
		email.trim() !== "" &&
		lastName.trim() !== "" &&
		firstName.trim() !== "" &&
		!isPending;

	async function submit() {
		if (!canSubmit) return;
		setError(null);

		try {
			setCreated(
				await onSubmit({
					email: email.trim(),
					lastName: lastName.trim(),
					firstName: firstName.trim(),
					patronymic: patronymic.trim() || undefined,
					role,
				}),
			);
		} catch (err) {
			setError(
				authErrorCode(err) === "email_taken"
					? "Аккаунт с этим адресом уже есть."
					: authErrorMessage(err, "Не удалось создать пользователя."),
			);
		}
	}

	if (created) {
		return (
			<Dialog.Root open onOpenChange={onClose} width={440}>
				<Dialog.Header>
					<Dialog.Title>Пользователь создан</Dialog.Title>
					<Dialog.Close />
				</Dialog.Header>

				<Dialog.Body className={s.body}>
					<p className={s.hint}>
						Передайте пользователю адрес и временный пароль. При первом входе он
						задаст свой пароль. Временный пароль показывается только сейчас —
						сохраните его перед закрытием.
					</p>

					<div className={s.credentials}>
						<div className={s.credRow}>
							<span className={s.credLabel}>Почта</span>
							<span className={s.credValue}>{created.user.email}</span>
						</div>
						<div className={s.credRow}>
							<span className={s.credLabel}>Пароль</span>
							<span className={s.credValue}>{created.temporaryPassword}</span>
						</div>
					</div>

					<CopyButton
						text={`Почта: ${created.user.email}\nВременный пароль: ${created.temporaryPassword}`}
					/>
				</Dialog.Body>

				<Dialog.Footer>
					<Dialog.BtnPrimary onClick={onClose}>Готово</Dialog.BtnPrimary>
				</Dialog.Footer>
			</Dialog.Root>
		);
	}

	const onEnter = (e: React.KeyboardEvent) => {
		if (e.key === "Enter") submit();
	};

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={440}>
			<Dialog.Header>
				<Dialog.Title>Новый пользователь</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<TextField
					label="Электронная почта"
					type="email"
					placeholder="user@company.com"
					autoComplete="off"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					onKeyDown={onEnter}
				/>
				<TextField
					label="Фамилия"
					value={lastName}
					onChange={(e) => setLastName(e.target.value)}
					onKeyDown={onEnter}
				/>
				<TextField
					label="Имя"
					value={firstName}
					onChange={(e) => setFirstName(e.target.value)}
					onKeyDown={onEnter}
				/>
				<TextField
					label="Отчество"
					placeholder="Необязательно"
					value={patronymic}
					onChange={(e) => setPatronymic(e.target.value)}
					onKeyDown={onEnter}
				/>
				<SelectField
					label="Роль"
					options={ROLE_OPTIONS}
					value={role}
					onChange={(e) => setRole(e.target.value as UserRole)}
				/>

				{error && <p className={s.error}>{error}</p>}
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={!canSubmit}>
					Создать
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}

function CopyButton({ text }: { text: string }) {
	const [copied, setCopied] = useState(false);

	return (
		<button
			type="button"
			className={s.copyBtn}
			onClick={async () => {
				await navigator.clipboard.writeText(text);
				setCopied(true);
			}}
		>
			{copied ? "Скопировано" : "Скопировать данные для входа"}
		</button>
	);
}
