import { useState } from "react";
import { TextField } from "@/shared/ui-kit/controls";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./CreateCatalogModal.module.css";

interface Props {
	open: boolean;
	isPending?: boolean;
	onSubmit: (name: string) => void;
	onClose: () => void;
}

/**
 * Обёртка монтирует диалог только на время показа: так поле начинается пустым
 * при каждом открытии, без сбрасывающего эффекта.
 */
export function CreateCatalogModal({ open, ...rest }: Props) {
	if (!open) return null;
	return <CreateCatalogDialog {...rest} />;
}

function CreateCatalogDialog({
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [name, setName] = useState("");

	const trimmed = name.trim();
	const canSubmit = trimmed !== "" && !isPending;

	function submit() {
		if (canSubmit) onSubmit(trimmed);
	}

	return (
		<Dialog.Root
			open
			// во время создания окно не закрываем: иначе ответ сервера пришёл бы
			// в уже размонтированную форму, а набранное имя было бы потеряно
			onOpenChange={() => !isPending && onClose()}
			width={360}
		>
			<Dialog.Header>
				<Dialog.Title>Новый каталог</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<TextField
					label="Название"
					placeholder="Например, Документы"
					value={name}
					onChange={(e) => setName(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter") submit();
					}}
				/>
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
