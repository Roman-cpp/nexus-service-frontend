import { ConfirmDialog, Dialog, TextField } from "@roman-cpp/nexus-ui-kit";
import { MarkdownEditor } from "@roman-cpp/nexus-ui-kit/markdown";
import { useState } from "react";
import type { Note, UpdateNoteDTO } from "@/entities/note";
import s from "./EditNoteModal.module.css";

const CONTENT_PLACEHOLDER = "# Заголовок\n\nТекст заметки в формате Markdown…";

interface Props {
	/** `null` — окно закрыто */
	note: Note | null;
	isPending?: boolean;
	onSubmit: (dto: UpdateNoteDTO) => void;
	onClose: () => void;
}

/**
 * Обёртка монтирует диалог только на время показа: так поля заполняются
 * содержимым заметки при каждом открытии, без сбрасывающего эффекта.
 */
export function EditNoteModal({ note, ...rest }: Props) {
	if (!note) return null;
	// key: смена заметки без закрытия окна перезаполнит поля, а не оставит
	// в них черновик предыдущей
	return <EditNoteDialog key={note.id} note={note} {...rest} />;
}

function EditNoteDialog({
	note,
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "note"> & { note: Note }) {
	const [title, setTitle] = useState(note.title);
	const [content, setContent] = useState(note.content);
	const [isDiscardOpen, setIsDiscardOpen] = useState(false);

	const isDirty = title !== note.title || content !== note.content;
	const canSubmit = isDirty && !isPending;

	/**
	 * Закрытие с несохранёнными правками спрашивает подтверждение. Диалог
	 * редактора при этом размонтируется, но состояние живёт здесь и переживает
	 * возврат из подтверждения.
	 */
	function requestClose() {
		if (isPending) return;
		if (isDirty) {
			setIsDiscardOpen(true);
			return;
		}
		onClose();
	}

	function submit() {
		if (!canSubmit) return;
		onSubmit({ title, content });
	}

	return (
		<>
			<Dialog.Root
				open={!isDiscardOpen}
				onOpenChange={requestClose}
				width={860}
			>
				<Dialog.Header>
					<Dialog.Title>Редактировать заметку</Dialog.Title>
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
						Сохранить
					</Dialog.BtnPrimary>
				</Dialog.Footer>
			</Dialog.Root>

			<ConfirmDialog
				open={isDiscardOpen}
				title="Закрыть без сохранения?"
				description="Правки не сохранятся."
				confirmLabel="Закрыть"
				cancelLabel="Продолжить"
				onConfirm={onClose}
				onCancel={() => setIsDiscardOpen(false)}
			/>
		</>
	);
}
