import { ConfirmDialog, Dialog, TextField } from "@roman-cpp/nexus-ui-kit";
import { MarkdownEditor } from "@roman-cpp/nexus-ui-kit/markdown";
import { useState } from "react";
import type { CreateNoteDTO } from "@/entities/note";
import s from "./CreateNoteModal.module.css";

const CONTENT_PLACEHOLDER = "# Заголовок\n\nТекст заметки в формате Markdown…";

interface Props {
	open: boolean;
	isPending?: boolean;
	onSubmit: (dto: CreateNoteDTO) => void;
	onClose: () => void;
}

/**
 * Обёртка монтирует диалог только на время показа: так форма начинается
 * пустой при каждом открытии, без сбрасывающего эффекта.
 */
export function CreateNoteModal({ open, ...rest }: Props) {
	if (!open) return null;
	return <CreateNoteDialog {...rest} />;
}

function CreateNoteDialog({
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [title, setTitle] = useState("");
	const [content, setContent] = useState("");
	const [isDiscardOpen, setIsDiscardOpen] = useState(false);

	const trimmedTitle = title.trim();
	const trimmedContent = content.trim();

	// заголовок или текст — заметка без обоих не имеет смысла, но и требовать
	// оба поля не за чем: список показывает безымянные как «Без названия»
	const hasInput = trimmedTitle !== "" || trimmedContent !== "";
	const canSubmit = hasInput && !isPending;

	/**
	 * Закрытие с набранным текстом спрашивает подтверждение. Диалог редактора
	 * при этом размонтируется, но состояние живёт здесь и переживает возврат.
	 */
	function requestClose() {
		if (isPending) return;
		if (hasInput) {
			setIsDiscardOpen(true);
			return;
		}
		onClose();
	}

	function submit() {
		if (!canSubmit) return;
		onSubmit({ title: trimmedTitle, content });
	}

	return (
		<>
			<Dialog.Root
				open={!isDiscardOpen}
				onOpenChange={requestClose}
				width={860}
			>
				<Dialog.Header>
					<Dialog.Title>Новая заметка</Dialog.Title>
					<Dialog.Close />
				</Dialog.Header>

				<Dialog.Body className={s.body}>
					<TextField
						label="Заголовок"
						placeholder="Без названия"
						value={title}
						onChange={(e) => setTitle(e.target.value)}
					/>

					<MarkdownEditor
						value={content}
						onChange={setContent}
						placeholder={CONTENT_PLACEHOLDER}
						height={320}
					/>
				</Dialog.Body>

				<Dialog.Footer>
					<Dialog.BtnCancel onClick={requestClose} disabled={isPending}>
						Отмена
					</Dialog.BtnCancel>
					<Dialog.BtnPrimary onClick={submit} disabled={!canSubmit}>
						Создать
					</Dialog.BtnPrimary>
				</Dialog.Footer>
			</Dialog.Root>

			<ConfirmDialog
				open={isDiscardOpen}
				title="Закрыть без сохранения?"
				description="Набранный текст не сохранится."
				confirmLabel="Закрыть"
				cancelLabel="Продолжить"
				onConfirm={onClose}
				onCancel={() => setIsDiscardOpen(false)}
			/>
		</>
	);
}
