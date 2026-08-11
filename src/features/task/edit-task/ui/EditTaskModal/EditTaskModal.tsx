import { useState } from "react";
import type { Task, TaskStatus, UpdateTaskDTO } from "@/entities/task";
import { TASK_STATUS_OPTIONS } from "@/entities/task";
import {
	SelectField,
	TextAreaField,
	TextField,
} from "@/shared/ui-kit/controls";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./EditTaskModal.module.css";

interface Props {
	/** `null` — окно закрыто */
	task: Task | null;
	isPending?: boolean;
	onSubmit: (dto: UpdateTaskDTO) => void;
	onClose: () => void;
}

/**
 * Обёртка монтирует диалог только на время показа: так поля заполняются
 * текущими значениями задачи при каждом открытии, без сбрасывающего эффекта.
 */
export function EditTaskModal({ task, ...rest }: Props) {
	if (!task) return null;
	// key: смена задачи без закрытия окна перезаполнит поля, а не оставит
	// в них черновик предыдущей
	return <EditTaskDialog key={task.id} task={task} {...rest} />;
}

function EditTaskDialog({
	task,
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "task"> & { task: Task }) {
	const [title, setTitle] = useState(task.title);
	const [description, setDescription] = useState(task.description);
	const [status, setStatus] = useState<TaskStatus>(task.status);

	const trimmedTitle = title.trim();
	const trimmedDescription = description.trim();

	const isDirty =
		trimmedTitle !== task.title ||
		trimmedDescription !== task.description ||
		status !== task.status;

	const canSubmit = trimmedTitle !== "" && isDirty && !isPending;

	function submit() {
		if (!canSubmit) return;
		onSubmit({
			title: trimmedTitle,
			description: trimmedDescription,
			status,
		});
	}

	return (
		<Dialog.Root
			open
			// во время сохранения окно не закрываем: при ошибке набранный текст
			// было бы уже не вернуть
			onOpenChange={() => !isPending && onClose()}
			width={440}
		>
			<Dialog.Header>
				<Dialog.Title>Редактировать задачу</Dialog.Title>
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
					Сохранить
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
