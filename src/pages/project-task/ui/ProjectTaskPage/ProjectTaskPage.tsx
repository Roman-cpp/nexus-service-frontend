import { DateField, SelectField } from "@roman-cpp/nexus-ui-kit";
import { isAxiosError } from "axios";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "@/core/toast";
import {
	byPosition,
	PROJECT_TASK_DESCRIPTION_MAX,
	PROJECT_TASK_PRIORITY_OPTIONS,
	type ProjectTask,
	type ProjectTaskPriority,
	type UpdateProjectTaskDTO,
	useProject,
	useProjectBoard,
	useProjectTask,
	useProjectTaskMutations,
} from "@/entities/project";
import { TransferTaskDialog } from "@/features/project/transfer-task";
import { TaskDetail } from "@/widgets/task-detail";
import s from "./ProjectTaskPage.module.css";

const NO_TOPIC = "__none__";

/** /projects/:id/tasks/:taskId — задача проекта отдельной страницей. */
export function ProjectTaskPage() {
	const { id = "", taskId = "" } = useParams();
	const project = useProject(id);
	const task = useProjectTask(id, taskId);

	return (
		<div className={s.page}>
			<nav className={s.crumbs} aria-label="Навигация">
				<Link to="/projects">Проекты</Link>
				<span aria-hidden="true">/</span>
				<Link to={`/projects/${id}`}>{project.data?.name ?? "Проект"}</Link>
			</nav>

			{task.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{task.isError && (
				<div className={s.emptyState}>
					{isAxiosError(task.error) && task.error.response?.status === 404
						? "Задача не найдена — возможно, её удалили или перенесли."
						: "Не удалось загрузить задачу"}
				</div>
			)}
			{/* key: другая задача — свежий черновик правки */}
			{task.data && <TaskView key={task.data.id} task={task.data} />}
		</div>
	);
}

function TaskView({ task }: { task: ProjectTask }) {
	const navigate = useNavigate();
	const { updateTask, deleteTask } = useProjectTaskMutations(task.projectId);
	// темы — те же, что на странице проекта, из того же кеша
	const { topics } = useProjectBoard(task.projectId);
	const [transferring, setTransferring] = useState(false);

	const topicOptions = [
		{ value: NO_TOPIC, label: "Без темы" },
		...[...(topics.data ?? [])]
			.sort(byPosition)
			.map((topic) => ({ value: topic.id, label: topic.name })),
	];

	function update(dto: UpdateProjectTaskDTO, error: string) {
		updateTask.mutate(
			{ id: task.id, dto },
			{ onError: () => toast({ title: error, variant: "error" }) },
		);
	}

	return (
		<>
			<TaskDetail
				task={task}
				descriptionMax={PROJECT_TASK_DESCRIPTION_MAX}
				isSaving={updateTask.isPending}
				onSave={(dto) => updateTask.mutateAsync({ id: task.id, dto })}
				onStatusChange={(status) =>
					update({ status }, "Не удалось сменить статус")
				}
				onDelete={() =>
					deleteTask.mutateAsync(task.id).then(
						() => {
							toast({ title: "Задача удалена", variant: "success" });
							navigate(`/projects/${task.projectId}`, { replace: true });
						},
						(err) => {
							toast({ title: "Не удалось удалить задачу", variant: "error" });
							throw err;
						},
					)
				}
			>
				<div className={s.field}>
					<SelectField
						label="Тема"
						options={topicOptions}
						value={task.topicId ?? NO_TOPIC}
						onChange={(e) =>
							update(
								{
									topicId: e.target.value === NO_TOPIC ? null : e.target.value,
								},
								"Не удалось сменить тему",
							)
						}
					/>
				</div>
				<div className={s.field}>
					<SelectField
						label="Приоритет"
						options={PROJECT_TASK_PRIORITY_OPTIONS}
						value={task.priority}
						onChange={(e) =>
							update(
								{ priority: e.target.value as ProjectTaskPriority },
								"Не удалось сменить приоритет",
							)
						}
					/>
				</div>
				<div className={s.field}>
					<DateField
						label="Срок"
						value={task.dueOn}
						onChange={(dueOn) =>
							dueOn !== task.dueOn &&
							update({ dueOn }, "Не удалось сохранить срок")
						}
					/>
				</div>
				<button
					type="button"
					className={s.transfer}
					onClick={() => setTransferring(true)}
				>
					Перенести в другой проект…
				</button>
			</TaskDetail>

			<TransferTaskDialog
				open={transferring}
				projectId={task.projectId}
				isPending={updateTask.isPending}
				onConfirm={(projectId) =>
					updateTask.mutate(
						{ id: task.id, dto: { projectId } },
						{
							onSuccess: (moved) => {
								setTransferring(false);
								toast({ title: "Задача перенесена", variant: "success" });
								navigate(`/projects/${moved.projectId}/tasks/${moved.id}`, {
									replace: true,
								});
							},
							onError: () =>
								toast({
									title: "Не удалось перенести задачу",
									variant: "error",
								}),
						},
					)
				}
				onClose={() => setTransferring(false)}
			/>
		</>
	);
}
