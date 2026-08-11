import { useState } from "react";
import type { CreateTaskDTO, TaskStatus } from "@/entities/task";
import { TASK_STATUS_OPTIONS } from "@/entities/task";
import {
	SelectField,
	TextAreaField,
	TextField,
} from "@/shared/ui-kit/controls";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./CreateTaskModal.module.css";

interface Props {
	open: boolean;
	isPending?: boolean;
	onSubmit: (dto: CreateTaskDTO) => void;
	onClose: () => void;
}

/**
 * Обёртка монтирует диалог только на время показа: так форма начинается
 * пустой при каждом открытии, без сбрасывающего эффекта.
 */
export function CreateTaskModal({ open, ...rest }: Props) {
	if (!open) return null;
	return <CreateTaskDialog {...rest} />;
}

function CreateTaskDialog({
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [title, setTitle] = useState("");
	const [description, setDescription] = useState("");
	const [status, setStatus] = useState<TaskStatus>("todo");

	const trimmedTitle = title.trim();
	const canSubmit = trimmedTitle !== "" && !isPending;

	function submit() {
		if (!canSubmit) return;
		onSubmit({
			title: trimmedTitle,
			description: description.trim(),
			status,
		});
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={440}>
			<Dialog.Header>
				<Dialog.Title>Новая задача</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<TextField
					label="Название"
					placeholder="Что нужно сделать"
					value={title}
					onChange={(e) => setTitle(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter") submit();
					}}
				/>

				<TextAreaField
					label="Описание"
					placeholder="Необязательно"
					rows={3}
					value={description}
					onChange={(e) => setDescription(e.target.value)}
				/>

				<SelectField
					label="Статус"
					options={TASK_STATUS_OPTIONS}
					value={status}
					onChange={(e) => setStatus(e.target.value as TaskStatus)}
				/>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={!canSubmit}>
					Добавить
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
