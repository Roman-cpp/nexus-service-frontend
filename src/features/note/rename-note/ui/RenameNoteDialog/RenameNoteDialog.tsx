import { useEffect, useRef, useState } from "react";
import type { Note } from "@/entities/note";
import { TextField } from "@/shared/ui-kit/controls";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./RenameNoteDialog.module.css";

const UNTITLED = "Без названия";

interface Props {
	/** `null` — окно закрыто */
	note: Note | null;
	isPending?: boolean;
	onSubmit: (title: string) => void;
	onClose: () => void;
}

/**
 * Обёртка монтирует диалог только на время показа: так поле заполняется
 * текущим заголовком при каждом открытии, без сбрасывающего эффекта.
 */
export function RenameNoteDialog({ note, ...rest }: Props) {
	if (!note) return null;
	// key: смена заметки без закрытия окна перезаполнит поле, а не оставит
	// в нём имя предыдущей
	return <RenameDialog key={note.id} note={note} {...rest} />;
}

function RenameDialog({
	note,
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "note"> & { note: Note }) {
	const [title, setTitle] = useState(note.title);
	const fieldRef = useRef<HTMLDivElement>(null);

	const trimmed = title.trim();
	// пустой заголовок разрешён — список покажет такую заметку как «Без
	// названия»; бессмысленно только сохранение прежнего имени
	const canSubmit = !isPending && trimmed !== note.title.trim();

	useEffect(() => {
		// Dialog ставит фокус на первый элемент окна — крестик. Для
		// переименования нужнее поле, и эффект родителя отрабатывает после
		// эффекта Dialog, поэтому перехватывает фокус, а не спорит с ним.
		const input = fieldRef.current?.querySelector("input");
		input?.focus();
		input?.select();
	}, []);

	function submit() {
		if (!canSubmit) return;
		onSubmit(trimmed);
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={420}>
			<Dialog.Header>
				<Dialog.Title>Переименовать заметку</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<div ref={fieldRef}>
					<TextField
						label="Заголовок"
						placeholder={UNTITLED}
						value={title}
						onChange={(e) => setTitle(e.target.value)}
						// поле в окне одно, Enter здесь — привычное подтверждение
						onKeyDown={(e) => {
							if (e.key === "Enter") submit();
						}}
					/>
				</div>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={!canSubmit}>
					{isPending ? "Сохраняем…" : "Переименовать"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
