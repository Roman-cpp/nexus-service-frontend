import { useState } from "react";
import {
	TASK_STATUS_LABEL,
	TASK_STATUS_OPTIONS,
	type Task,
	type TaskStatus,
	useTaskStore,
} from "@/entities/task";
import { CreateTaskModal } from "@/features/task/create-task";
import { EditTaskModal } from "@/features/task/edit-task";
import { ConfirmDialog } from "@/shared/ui-kit/overlays";
import t from "./TasksPage.module.css";

const ALL_STATUS = "__all__";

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
	const [activeStatus, setActiveStatus] = useState<
		TaskStatus | typeof ALL_STATUS
	>(ALL_STATUS);

	// фильтрует сервер: счётчики всё равно приходят по всем задачам,
	// поэтому чипы остаются на месте при любом выбранном статусе
	const {
		tasks,
		counts,
		isTasksLoading,
		isTasksError,
		createTask,
		updateTask,
		deleteTask,
		isCreatingTask,
		isSavingTask,
	} = useTaskStore({
		status: activeStatus === ALL_STATUS ? null : activeStatus,
	});

	const [isCreateOpen, setIsCreateOpen] = useState(false);
	const [editingTask, setEditingTask] = useState<Task | null>(null);
	const [pendingDelete, setPendingDelete] = useState<Task | null>(null);

	const handleChangeStatus = (id: string, status: TaskStatus) => {
		updateTask({ id, dto: { status } });
	};

	const handleConfirmDelete = () => {
		if (!pendingDelete) return;

		deleteTask(pendingDelete.id);
		if (editingTask?.id === pendingDelete.id) setEditingTask(null);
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
					<span className={t.chipCount}>{counts.total}</span>
				</button>

				{TASK_STATUS_OPTIONS.map((option) => (
					<button
						key={option.value}
						type="button"
						className={`${t.chip} ${activeStatus === option.value ? t.chipActive : ""}`}
						onClick={() => setActiveStatus(option.value)}
					>
						<span className={`${t.chipDot} ${STATUS_CLASS[option.value]}`} />
						{option.label}
						<span className={t.chipCount}>{counts[option.value]}</span>
					</button>
				))}
			</div>

			<div className={t.listHeader}>
				<div className={t.sectionLabel}>
					Задачи
					{activeStatus !== ALL_STATUS &&
						` · ${TASK_STATUS_LABEL[activeStatus]}`}
				</div>
				<button
					type="button"
					className={t.newTaskBtn}
					onClick={() => setIsCreateOpen(true)}
				>
					+ Новая задача
				</button>
			</div>

			{tasks.length === 0 ? (
				<div className={t.emptyState}>
					<span className={t.emptyIcon}>
						<TaskGlyph />
					</span>
					{isTasksLoading && "Загрузка…"}
					{isTasksError && "Не удалось загрузить задачи"}
					{!isTasksLoading &&
						!isTasksError &&
						(activeStatus === ALL_STATUS
							? "Задач пока нет"
							: "В этом статусе задач нет")}
				</div>
			) : (
				<div className={t.card}>
					{tasks.map((task) => (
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
								{/* статус меняется прямо в строке: это одно движение,
								    ради которого открывать форму незачем */}
								<select
									className={`${t.statusSelect} ${STATUS_CLASS[task.status]}`}
									value={task.status}
									onChange={(e) =>
										handleChangeStatus(task.id, e.target.value as TaskStatus)
									}
									aria-label={`Статус задачи «${task.title}»`}
								>
									{TASK_STATUS_OPTIONS.map((option) => (
										<option key={option.value} value={option.value}>
											{option.label}
										</option>
									))}
								</select>
								<button
									type="button"
									className={t.iconBtn}
									onClick={() => setEditingTask(task)}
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
					))}
				</div>
			)}

			<CreateTaskModal
				open={isCreateOpen}
				isPending={isCreatingTask}
				onSubmit={(dto) =>
					createTask(dto, { onSuccess: () => setIsCreateOpen(false) })
				}
				onClose={() => setIsCreateOpen(false)}
			/>

			<EditTaskModal
				task={editingTask}
				isPending={isSavingTask}
				onSubmit={(dto) => {
					if (!editingTask) return;
					// окно закрывается только после успеха: иначе при ошибке
					// сохранения набранный текст было бы уже не вернуть
					updateTask(
						{ id: editingTask.id, dto },
						{ onSuccess: () => setEditingTask(null) },
					);
				}}
				onClose={() => setEditingTask(null)}
			/>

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
