import { Dialog, TextField } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { codeErrorMessage } from "@/core/auth";
import type { AdminUser } from "@/entities/admin-user";
import s from "./DeleteUserDialog.module.css";

/**
 * soft — первый шаг: аккаунт можно будет вернуть. permanent — второй шаг,
 * только для уже удалённого, отменить нельзя.
 */
export type DeleteUserMode = "soft" | "permanent";

interface Props {
	/** null — диалог закрыт. */
	user: AdminUser | null;
	mode: DeleteUserMode;
	isPending?: boolean;
	/** Бросает при ошибке — текст ошибки диалог покажет сам. */
	onConfirm: (user: AdminUser) => Promise<unknown>;
	onClose: () => void;
}

/**
 * Подтверждение удаления пользователя модератором. Удаление навсегда
 * требует ввести почту аккаунта: случайный клик не должен стирать его
 * без следа.
 *
 * Обёртка монтирует диалог только на время показа: так поле подтверждения
 * и ошибка сбрасываются при каждом открытии.
 */
export function DeleteUserDialog({ user, ...rest }: Props) {
	if (!user) return null;
	return <DeleteUserDialogOpen key={user.id} user={user} {...rest} />;
}

function DeleteUserDialogOpen({
	user,
	mode,
	isPending = false,
	onConfirm,
	onClose,
}: Props & { user: AdminUser }) {
	const [typedEmail, setTypedEmail] = useState("");
	const [error, setError] = useState<string | null>(null);

	const permanent = mode === "permanent";
	const confirmed =
		!permanent || typedEmail.trim().toLowerCase() === user.email;
	const canSubmit = confirmed && !isPending;

	async function submit() {
		if (!canSubmit) return;
		setError(null);
		try {
			await onConfirm(user);
			onClose();
		} catch (err) {
			setError(codeErrorMessage(err));
		}
	}

	return (
		<Dialog.Root
			open
			role="alertdialog"
			onOpenChange={() => !isPending && onClose()}
			width={440}
		>
			<Dialog.Header>
				<Dialog.Title>
					{permanent ? "Удалить навсегда?" : "Удалить пользователя?"}
				</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				{permanent ? (
					<>
						<p className={s.hint}>
							Аккаунт <strong>{user.email}</strong> будет стёрт из базы вместе с
							сессиями. Восстановить его будет нельзя. Данные пользователя в
							других разделах платформы останутся.
						</p>
						<TextField
							label="Введите почту пользователя для подтверждения"
							placeholder={user.email}
							autoComplete="off"
							value={typedEmail}
							onChange={(e) => setTypedEmail(e.target.value)}
							onKeyDown={(e) => e.key === "Enter" && submit()}
						/>
					</>
				) : (
					<p className={s.hint}>
						Аккаунт <strong>{user.email}</strong> будет отключён, его сессии
						завершатся, а адрес освободится. Какое-то время его можно будет
						восстановить во вкладке «Удалённые» — там же он удаляется навсегда.
					</p>
				)}

				{error && <p className={s.error}>{error}</p>}
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnDanger onClick={submit} disabled={!canSubmit}>
					{permanent ? "Удалить навсегда" : "Удалить"}
				</Dialog.BtnDanger>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
