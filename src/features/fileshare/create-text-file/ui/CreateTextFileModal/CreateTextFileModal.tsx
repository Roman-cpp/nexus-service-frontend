import { useState } from "react";
import { TextAreaField, TextField } from "@/shared/ui-kit/controls";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./CreateTextFileModal.module.css";

interface Props {
	open: boolean;
	isPending?: boolean;
	onSubmit: (fileName: string, text: string) => void;
	onClose: () => void;
}

/**
 * Как и у создания каталога: диалог монтируется только на время показа, чтобы
 * поля начинались пустыми при каждом открытии без сбрасывающего эффекта.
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
	const [text, setText] = useState("");

	const trimmedName = fileName.trim();
	// Содержимое не проверяем: пустой файл разрешён намеренно — это заготовка,
	// которую наполняют позже через правку.
	const canSubmit = trimmedName !== "" && !isPending;

	function submit() {
		if (canSubmit) onSubmit(trimmedName, text);
	}

	return (
		<Dialog.Root
			open
			// во время отправки окно не закрываем: ответ пришёл бы в
			// размонтированную форму, а набранный текст был бы потерян
			onOpenChange={() => !isPending && onClose()}
			width={720}
		>
			<Dialog.Header>
				<Dialog.Title>Новый текстовый файл</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<TextField
					label="Имя файла"
					placeholder="Например, notes.md"
					value={fileName}
					onChange={(e) => setFileName(e.target.value)}
					onKeyDown={(e) => {
						// Enter отправляет только из строки имени: в текстовом поле
						// он переводит строку, как и положено
						if (e.key === "Enter") submit();
					}}
				/>
				<TextAreaField
					label="Содержимое"
					hint="Можно оставить пустым и заполнить позже"
					placeholder="Текст файла"
					className={s.text}
					value={text}
					onChange={(e) => setText(e.target.value)}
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
