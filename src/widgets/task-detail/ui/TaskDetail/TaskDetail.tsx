import { ConfirmDialog, TextField } from "@roman-cpp/nexus-ui-kit";
import { Markdown, MarkdownEditor } from "@roman-cpp/nexus-ui-kit/markdown";
import { type ReactNode, useEffect, useState } from "react";
import { useBlocker } from "react-router";
import { toast } from "@/core/toast";
import { TASK_STATUS_OPTIONS, type TaskStatus } from "@/entities/task";
import { fieldViolations } from "@/shared/lib";
import s from "./TaskDetail.module.css";

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	year: "numeric",
	hour: "2-digit",
	minute: "2-digit",
});

/** То общее, что есть и у задачи из «Задач», и у задачи проекта. */
export interface TaskDetailValue {
	title: string;
	description: string;
	status: TaskStatus;
	createdAt: string;
	updatedAt: string;
}

interface Props {
	task: TaskDetailValue;
	/** Как на сервере: длина описания после обрезки краёв. */
	descriptionMax: number;
	/** Открыть сразу в правке — из списка («карандаш»). */
	initialEditing?: boolean;
	isSaving: boolean;
	/** Сохранение названия и описания; ошибка полей подсветит их. */
	onSave: (dto: { title: string; description: string }) => Promise<unknown>;
	onStatusChange: (status: TaskStatus) => void;
	/** Удаление после подтверждения; ошибка закроет окно подтверждения. */
	onDelete: () => Promise<unknown>;
	/** Поля, которых у общей задачи нет: тема, приоритет, срок. */
	children?: ReactNode;
}

/**
 * Карточка задачи с правкой на месте: название, статус чипами, описание в
 * Markdown, «Сохранить» / «Отмена», Ctrl+S и вопрос при уходе с
 * несохранённым. Страница задачи и страница задачи проекта отличаются
 * только тем, что вокруг.
 */
export function TaskDetail({
	task,
	descriptionMax,
	initialEditing = false,
	isSaving,
	onSave,
	onStatusChange,
	onDelete,
	children,
}: Props) {
	const [editing, setEditing] = useState(initialEditing);
	const [title, setTitle] = useState(task.title);
	const [description, setDescription] = useState(task.description);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [confirmCancel, setConfirmCancel] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);

	const trimmedTitle = title.trim();
	const trimmedDescription = description.trim();
	const dirty =
		editing &&
		(trimmedTitle !== task.title || trimmedDescription !== task.description);
	const tooLong = trimmedDescription.length > descriptionMax;
	const canSave = trimmedTitle !== "" && dirty && !tooLong && !isSaving;

	// несохранённое не теряется молча: ни при уходе внутри приложения,
	// ни при закрытии вкладки
	const blocker = useBlocker(
		({ currentLocation, nextLocation }) =>
			dirty && currentLocation.pathname !== nextLocation.pathname,
	);
	useEffect(() => {
		if (!dirty) return;
		const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
		window.addEventListener("beforeunload", onUnload);
		return () => window.removeEventListener("beforeunload", onUnload);
	}, [dirty]);

	function startEditing() {
		setTitle(task.title);
		setDescription(task.description);
		setErrors({});
		setEditing(true);
	}

	function stopEditing() {
		setEditing(false);
		setConfirmCancel(false);
		setErrors({});
	}

	function save() {
		if (!canSave) return;
		setErrors({});
		onSave({ title: trimmedTitle, description: trimmedDescription }).then(
			() => setEditing(false),
			(err) => {
				const fields = fieldViolations(err);
				setErrors(fields);
				if (Object.keys(fields).length === 0) {
					toast({ title: "Не удалось сохранить задачу", variant: "error" });
				}
			},
		);
	}

	return (
		<>
			<section className={s.card}>
				<div className={s.titleRow}>
					{editing ? (
						<div className={s.titleField}>
							<TextField
								label="Название"
								placeholder="Что нужно сделать"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Enter") save();
								}}
							/>
							{errors.title && (
								<p className={s.fieldError} role="alert">
									{errors.title}
								</p>
							)}
						</div>
					) : (
						<h1
							className={`${s.title} ${task.status === "done" ? s.titleDone : ""}`}
						>
							{task.title}
						</h1>
					)}

					<div className={s.titleActions}>
						{editing ? (
							<>
								<button
									type="button"
									className={s.btn}
									onClick={() =>
										dirty ? setConfirmCancel(true) : stopEditing()
									}
									disabled={isSaving}
								>
									Отмена
								</button>
								<button
									type="button"
									className={`${s.btn} ${s.btnPrimary}`}
									onClick={save}
									disabled={!canSave}
									title="Ctrl+S"
								>
									{isSaving ? "Сохраняем…" : "Сохранить"}
								</button>
							</>
						) : (
							<>
								<button type="button" className={s.btn} onClick={startEditing}>
									Изменить
								</button>
								<button
									type="button"
									className={`${s.btn} ${s.btnDanger}`}
									onClick={() => setConfirmDelete(true)}
								>
									Удалить
								</button>
							</>
						)}
					</div>
				</div>

				{/* статус — одно нажатие, без режима правки */}
				<fieldset className={s.statuses} aria-label="Статус">
					{TASK_STATUS_OPTIONS.map((option) => (
						<button
							key={option.value}
							type="button"
							aria-pressed={task.status === option.value}
							className={`${s.statusChip} ${task.status === option.value ? s.statusChipActive : ""}`}
							onClick={() =>
								task.status !== option.value && onStatusChange(option.value)
							}
						>
							{option.label}
						</button>
					))}
				</fieldset>

				{children && <div className={s.extra}>{children}</div>}

				<p className={s.meta}>
					Создана {dateFormat.format(new Date(task.createdAt))}
					{task.updatedAt !== task.createdAt &&
						` · изменена ${dateFormat.format(new Date(task.updatedAt))}`}
				</p>
			</section>

			<section className={s.descriptionCard}>
				<div className={s.descriptionHeader}>
					<span className={s.descriptionTitle}>Описание</span>
					{editing && (
						<span
							className={`${s.counter} ${tooLong ? s.counterOver : ""}`}
							aria-live="polite"
						>
							{trimmedDescription.length} / {descriptionMax}
						</span>
					)}
				</div>

				{editing ? (
					<>
						<MarkdownEditor
							value={description}
							onChange={setDescription}
							onSave={save}
							placeholder="Подробности, шаги, ссылки — в Markdown"
							height="auto"
							className={s.editor}
							aria-label="Описание задачи"
						/>
						{(errors.description || tooLong) && (
							<p className={s.fieldError} role="alert">
								{errors.description ??
									`Описание длиннее ${descriptionMax} символов`}
							</p>
						)}
					</>
				) : task.description ? (
					<div className={s.description}>
						<Markdown content={task.description} />
					</div>
				) : (
					<div className={s.descriptionEmpty}>
						Описания пока нет.
						<button type="button" className={s.linkBtn} onClick={startEditing}>
							Добавить
						</button>
					</div>
				)}
			</section>

			<ConfirmDialog
				open={confirmCancel}
				title="Отменить правку?"
				description="Изменения в задаче пропадут."
				confirmLabel="Отменить правку"
				cancelLabel="Продолжить"
				onConfirm={stopEditing}
				onCancel={() => setConfirmCancel(false)}
			/>

			<ConfirmDialog
				open={confirmDelete}
				title="Удалить задачу?"
				description={`«${task.title}» будет удалена безвозвратно.`}
				onConfirm={() => {
					onDelete().catch(() => setConfirmDelete(false));
				}}
				onCancel={() => setConfirmDelete(false)}
			/>

			<ConfirmDialog
				open={blocker.state === "blocked"}
				title="Уйти без сохранения?"
				description="Изменения в задаче пропадут."
				confirmLabel="Уйти"
				cancelLabel="Остаться"
				onConfirm={() => blocker.proceed?.()}
				onCancel={() => blocker.reset?.()}
			/>
		</>
	);
}
