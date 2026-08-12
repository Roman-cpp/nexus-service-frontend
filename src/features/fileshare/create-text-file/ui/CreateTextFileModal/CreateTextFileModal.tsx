import { useState } from "react";
import { TextField } from "@/shared/ui-kit/controls";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./CreateTextFileModal.module.css";

interface Props {
	open: boolean;
	isPending?: boolean;
	onSubmit: (fileName: string) => void;
	onClose: () => void;
}

/**
 * Как и у создания каталога: диалог монтируется только на время показа, чтобы
 * поле начиналось пустым при каждом открытии без сбрасывающего эффекта.
 */
export function CreateTextFileModal({ open, ...rest }: Props) {
	if (!open) return null;
	return <CreateTextFileDialog {...rest} />;
}

function CreateTextFileDialog({
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [fileName, setFileName] = useState("");

	const trimmed = fileName.trim();
	const canSubmit = trimmed !== "" && !isPending;

	function submit() {
		if (canSubmit) onSubmit(trimmed);
	}

	return (
		<Dialog.Root
			open
			// во время создания окно не закрываем: иначе ответ сервера пришёл бы
			// в уже размонтированную форму
			onOpenChange={() => !isPending && onClose()}
			width={360}
		>
			<Dialog.Header>
				<Dialog.Title>Новый файл</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<TextField
					label="Имя файла"
					placeholder="Например, notes.md"
					hint="Файл создастся пустым — наполнить его можно через «Редактировать»"
					value={fileName}
					onChange={(e) => setFileName(e.target.value)}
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
