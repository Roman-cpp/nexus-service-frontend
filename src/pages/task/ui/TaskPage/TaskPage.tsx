import { isAxiosError } from "axios";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "@/core/toast";
import { type Task, useTask, useTaskMutations } from "@/entities/task";
import { TaskDetail } from "@/widgets/task-detail";
import s from "./TaskPage.module.css";

/** Как на сервере (domain/task/dto.go): длина описания после обрезки краёв. */
const DESCRIPTION_MAX = 2000;

/** /tasks/:id — задача целиком: статус, описание в Markdown, правка. */
export function TaskPage() {
	const { id = "" } = useParams();
	const task = useTask(id);

	return (
		<div className={s.page}>
			<Link to="/tasks" className={s.back}>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M10 3.5L5.5 8l4.5 4.5" />
				</svg>
				Задачи
			</Link>

			{task.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{task.isError && (
				<div className={s.emptyState}>
					{isAxiosError(task.error) && task.error.response?.status === 404
						? "Задача не найдена — возможно, её удалили."
						: "Не удалось загрузить задачу"}
				</div>
			)}
			{/* key: другая задача — свежий черновик правки */}
			{task.data && <TaskView key={task.data.id} task={task.data} />}
		</div>
	);
}

function TaskView({ task }: { task: Task }) {
	const location = useLocation();
	const navigate = useNavigate();
	const { updateTask, deleteTask } = useTaskMutations();

	// из списка («карандаш») задачу открывают сразу в правке
	const [initialEditing] = useState<boolean>(
		() => (location.state as { edit?: boolean } | null)?.edit === true,
	);

	// флаг «сразу в правку» одноразовый: после обновления страницы или
	// возврата назад задача открывается на чтение
	useEffect(() => {
		if ((location.state as { edit?: boolean } | null)?.edit) {
			navigate(location.pathname, { replace: true, state: null });
		}
	}, [location, navigate]);

	return (
		<TaskDetail
			task={task}
			descriptionMax={DESCRIPTION_MAX}
			initialEditing={initialEditing}
			isSaving={updateTask.isPending}
			onSave={(dto) => updateTask.mutateAsync({ id: task.id, dto })}
			onStatusChange={(status) =>
				updateTask.mutate(
					{ id: task.id, dto: { status } },
					{
						onError: () =>
							toast({ title: "Не удалось сменить статус", variant: "error" }),
					},
				)
			}
			onDelete={() =>
				deleteTask.mutateAsync(task.id).then(
					() => {
						toast({ title: "Задача удалена", variant: "success" });
						navigate("/tasks", { replace: true });
					},
					(err) => {
						toast({ title: "Не удалось удалить задачу", variant: "error" });
						throw err;
					},
				)
			}
		/>
	);
}
