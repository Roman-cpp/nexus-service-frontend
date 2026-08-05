import { useMemo, useState } from "react";
import { ConfirmDialog } from "@/shared/ui-kit/overlays";
import t from "./TasksPage.module.css";

type TaskStatus = "todo" | "in_progress" | "done";

type Task = {
	id: string;
	title: string;
	description: string;
	status: TaskStatus;
	createdAt: string;
};

const ALL_STATUS = "__all__";

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
	{ value: "todo", label: "К выполнению" },
	{ value: "in_progress", label: "В работе" },
	{ value: "done", label: "Готово" },
];

const STATUS_LABEL: Record<TaskStatus, string> = {
	todo: "К выполнению",
	in_progress: "В работе",
	done: "Готово",
};

const STATUS_CLASS: Record<TaskStatus, string> = {
	todo: t.statusTodo,
	in_progress: t.statusInProgress,
	done: t.statusDone,
};

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "short",
});

function formatDate(iso: string): string {
	return dateFormatter.format(new Date(iso));
}

function createId(): string {
	return crypto.randomUUID();
}

/** Заглушка вместо серверных данных — страница пока только шаблон. */
const MOCK_TASKS: Task[] = [
	{
		id: "mock-1",
		title: "Согласовать схему API задач",
		description: "Поля, статусы и пагинация для nexus-service",
		status: "in_progress",
		createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
	},
	{
		id: "mock-2",
		title: "Добавить миграцию таблицы tasks",
		description: "",
		status: "todo",
		createdAt: new Date(Date.now() - 86_400_000).toISOString(),
	},
	{
		id: "mock-3",
		title: "Свести макет страницы задач",
		description: "Фильтр по статусу, инлайн-редактирование, удаление",
		status: "done",
		createdAt: new Date().toISOString(),
	},
];

function EditIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M11 2.5l2.5 2.5-8 8-3 .5.5-3z" />
		</svg>
	);
}

function TrashIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M3 4.5h10" />
			<path d="M6.3 4.5V3a1 1 0 011-1h1.4a1 1 0 011 1v1.5" />
			<path d="M4.5 4.5l.5 8.5a1 1 0 001 1h4a1 1 0 001-1l.5-8.5" />
			<path d="M6.7 7.3v4M9.3 7.3v4" />
		</svg>
	);
}

function TaskGlyph() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
			<path d="M5.5 8l1.8 1.8L11 6" />
		</svg>
	);
}

export function TasksPage() {
	const [tasks, setTasks] = useState<Task[]>(MOCK_TASKS);
	const [activeStatus, setActiveStatus] = useState<
		TaskStatus | typeof ALL_STATUS
	>(ALL_STATUS);

	const [title, setTitle] = useState("");
	const [description, setDescription] = useState("");
	const [formStatus, setFormStatus] = useState<TaskStatus>("todo");

	const [editingId, setEditingId] = useState<string | null>(null);
	const [editTitle, setEditTitle] = useState("");
	const [editDescription, setEditDescription] = useState("");
	const [editStatus, setEditStatus] = useState<TaskStatus>("todo");

	const [pendingDelete, setPendingDelete] = useState<Task | null>(null);

	const countByStatus = (status: TaskStatus) =>
		tasks.filter((task) => task.status === status).length;

	const visibleTasks = useMemo(
		() =>
			activeStatus === ALL_STATUS
				? tasks
				: tasks.filter((task) => task.status === activeStatus),
		[tasks, activeStatus],
	);

	const handleCreateTask = () => {
		const trimmedTitle = title.trim();
		if (!trimmedTitle) return;

		const task: Task = {
			id: createId(),
			title: trimmedTitle,
			description: description.trim(),
			status: formStatus,
			createdAt: new Date().toISOString(),
		};

		setTasks((prev) => [task, ...prev]);
		setTitle("");
		setDescription("");
		setFormStatus("todo");
	};

	const handleChangeStatus = (id: string, status: TaskStatus) => {
		setTasks((prev) =>
			prev.map((task) => (task.id === id ? { ...task, status } : task)),
		);
	};

	const handleStartEdit = (task: Task) => {
		setEditingId(task.id);
		setEditTitle(task.title);
		setEditDescription(task.description);
		setEditStatus(task.status);
	};

	const handleCancelEdit = () => {
		setEditingId(null);
		setEditTitle("");
		setEditDescription("");
		setEditStatus("todo");
	};

	const handleSaveEdit = () => {
		const trimmedTitle = editTitle.trim();
		if (!editingId || !trimmedTitle) return;

		setTasks((prev) =>
			prev.map((task) =>
				task.id === editingId
					? {
							...task,
							title: trimmedTitle,
							description: editDescription.trim(),
							status: editStatus,
						}
					: task,
			),
		);
		handleCancelEdit();
	};

	const handleConfirmDelete = () => {
		if (!pendingDelete) return;
		setTasks((prev) => prev.filter((task) => task.id !== pendingDelete.id));
		if (editingId === pendingDelete.id) handleCancelEdit();
		setPendingDelete(null);
	};

	return (
		<>
			<div className={t.sectionLabel}>Статус</div>
			<div className={t.filterRow}>
				<button
					type="button"
					className={`${t.chip} ${activeStatus === ALL_STATUS ? t.chipActive : ""}`}
					onClick={() => setActiveStatus(ALL_STATUS)}
				>
					Все
					<span className={t.chipCount}>{tasks.length}</span>
				</button>

				{STATUS_OPTIONS.map((option) => (
					<button
						key={option.value}
						type="button"
						className={`${t.chip} ${activeStatus === option.value ? t.chipActive : ""}`}
						onClick={() => setActiveStatus(option.value)}
					>
						<span className={`${t.chipDot} ${STATUS_CLASS[option.value]}`} />
						{option.label}
						<span className={t.chipCount}>{countByStatus(option.value)}</span>
					</button>
				))}
			</div>

			<div className={t.sectionLabel}>Новая задача</div>
			<div className={t.formCard}>
				<div className={t.formRow}>
					<input
						className={t.textInput}
						type="text"
						placeholder="Что нужно сделать"
						value={title}
						onChange={(e) => setTitle(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") handleCreateTask();
						}}
					/>
				</div>
				<div className={t.formRow}>
					<input
						className={t.textInput}
						type="text"
						placeholder="Описание (необязательно)"
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") handleCreateTask();
						}}
					/>
					<select
						className={t.formSelect}
						value={formStatus}
						onChange={(e) => setFormStatus(e.target.value as TaskStatus)}
					>
						{STATUS_OPTIONS.map((option) => (
							<option key={option.value} value={option.value}>
								{option.label}
							</option>
						))}
					</select>
					<button
						type="button"
						className={t.sendBtn}
						onClick={handleCreateTask}
						disabled={!title.trim()}
					>
						Добавить
					</button>
				</div>
			</div>

			<div className={t.sectionLabel}>
				Задачи
				{activeStatus !== ALL_STATUS && ` · ${STATUS_LABEL[activeStatus]}`}
			</div>

			{visibleTasks.length === 0 ? (
				<div className={t.emptyState}>
					<span className={t.emptyIcon}>
						<TaskGlyph />
					</span>
					{activeStatus === ALL_STATUS
						? "Задач пока нет"
						: "В этом статусе задач нет"}
				</div>
			) : (
				<div className={t.card}>
					{visibleTasks.map((task) => {
						if (task.id === editingId) {
							return (
								<div
									key={task.id}
									className={`${t.taskRow} ${t.taskRowEditing}`}
								>
									<div className={t.editRow}>
										<input
											className={t.editInput}
											type="text"
											placeholder="Название"
											value={editTitle}
											onChange={(e) => setEditTitle(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter") handleSaveEdit();
												if (e.key === "Escape") handleCancelEdit();
											}}
											autoFocus
										/>
										<input
											className={t.editInput}
											type="text"
											placeholder="Описание"
											value={editDescription}
											onChange={(e) => setEditDescription(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter") handleSaveEdit();
												if (e.key === "Escape") handleCancelEdit();
											}}
										/>
										<select
											className={t.editSelect}
											value={editStatus}
											onChange={(e) =>
												setEditStatus(e.target.value as TaskStatus)
											}
										>
											{STATUS_OPTIONS.map((option) => (
												<option key={option.value} value={option.value}>
													{option.label}
												</option>
											))}
										</select>
										<button
											type="button"
											className={t.saveBtn}
											onClick={handleSaveEdit}
											disabled={!editTitle.trim()}
										>
											Сохранить
										</button>
										<button
											type="button"
											className={t.cancelBtn}
											onClick={handleCancelEdit}
										>
											Отмена
										</button>
									</div>
								</div>
							);
						}

						return (
							<div key={task.id} className={t.taskRow}>
								<span
									className={`${t.statusMark} ${STATUS_CLASS[task.status]}`}
								/>

								<div className={t.taskInfo}>
									<span
										className={`${t.taskTitle} ${task.status === "done" ? t.taskTitleDone : ""}`}
									>
										{task.title}
									</span>
									<span className={t.taskMeta}>
										{task.description
											? `${task.description} · ${formatDate(task.createdAt)}`
											: formatDate(task.createdAt)}
									</span>
								</div>

								<div className={t.taskActions}>
									<select
										className={`${t.statusSelect} ${STATUS_CLASS[task.status]}`}
										value={task.status}
										onChange={(e) =>
											handleChangeStatus(task.id, e.target.value as TaskStatus)
										}
										aria-label={`Статус задачи «${task.title}»`}
									>
										{STATUS_OPTIONS.map((option) => (
											<option key={option.value} value={option.value}>
												{option.label}
											</option>
										))}
									</select>
									<button
										type="button"
										className={t.iconBtn}
										onClick={() => handleStartEdit(task)}
										aria-label="Редактировать задачу"
										title="Редактировать задачу"
									>
										<EditIcon />
									</button>
									<button
										type="button"
										className={`${t.iconBtn} ${t.iconBtnDanger}`}
										onClick={() => setPendingDelete(task)}
										aria-label="Удалить задачу"
										title="Удалить задачу"
									>
										<TrashIcon />
									</button>
								</div>
							</div>
						);
					})}
				</div>
			)}

			<ConfirmDialog
				open={pendingDelete !== null}
				title="Удалить задачу?"
				description={
					pendingDelete
						? `«${pendingDelete.title}» будет удалена безвозвратно.`
						: undefined
				}
				onConfirm={handleConfirmDelete}
				onCancel={() => setPendingDelete(null)}
			/>
		</>
	);
}
