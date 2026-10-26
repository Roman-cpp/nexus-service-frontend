import {
	anchorFromElement,
	ConfirmDialog,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "@/core/toast";
import {
	PROJECT_COLOR_VALUE,
	PROJECT_STATUS_LABEL,
	type ProjectListFilter,
	type ProjectSummary,
	useProject,
	useProjectMutations,
	useProjects,
} from "@/entities/project";
import {
	ProjectFormDialog,
	type ProjectFormValues,
} from "@/features/project/project-form";
import { descriptionExcerpt, fieldViolations } from "@/shared/lib";
import s from "./ProjectsPage.module.css";

const FILTERS: { value: ProjectListFilter; label: string }[] = [
	{ value: "active", label: "Активные" },
	{ value: "done", label: "Завершённые" },
	{ value: "archived", label: "Архив" },
	{ value: "all", label: "Все" },
];

const EMPTY_TEXT: Record<ProjectListFilter, string> = {
	active: "Активных проектов нет.",
	done: "Завершённых проектов пока нет.",
	archived: "В архиве пусто.",
	all: "Проектов пока нет.",
};

function DotsIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="3.5" cy="8" r="1.2" />
			<circle cx="8" cy="8" r="1.2" />
			<circle cx="12.5" cy="8" r="1.2" />
		</svg>
	);
}

/** /projects — проекты карточками: статус, прогресс, просроченные. */
export function ProjectsPage() {
	const navigate = useNavigate();
	const [filter, setFilter] = useState<ProjectListFilter>("active");
	const projects = useProjects(filter);
	const { createProject, updateProject, deleteProject } = useProjectMutations();

	const [creating, setCreating] = useState(false);
	// правке нужно описание целиком, а в списке — только начало
	const [editingId, setEditingId] = useState<string | null>(null);
	const editing = useProject(editingId ?? "");
	const [deleting, setDeleting] = useState<ProjectSummary | null>(null);
	const [menu, setMenu] = useState<{
		project: ProjectSummary;
		anchor: ContextMenuAnchor;
	} | null>(null);
	const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

	function closeForm() {
		setCreating(false);
		setEditingId(null);
		setServerErrors({});
	}

	function onFormError(err: unknown) {
		const fields = fieldViolations(err);
		setServerErrors(fields);
		if (Object.keys(fields).length === 0) {
			toast({ title: "Не удалось сохранить проект", variant: "error" });
		}
	}

	function submit(values: ProjectFormValues) {
		if (editingId) {
			updateProject.mutate(
				{ id: editingId, dto: values },
				{ onSuccess: closeForm, onError: onFormError },
			);
			return;
		}
		createProject.mutate(values, {
			onSuccess: (project) => {
				closeForm();
				navigate(`/projects/${project.id}`);
			},
			onError: onFormError,
		});
	}

	function setArchived(project: ProjectSummary, archived: boolean) {
		updateProject.mutate(
			{ id: project.id, dto: { status: archived ? "archived" : "active" } },
			{
				onSuccess: () =>
					toast({
						title: archived ? "Проект в архиве" : "Проект возвращён из архива",
						variant: "success",
					}),
				onError: () =>
					toast({ title: "Не удалось изменить проект", variant: "error" }),
			},
		);
	}

	const list = projects.data ?? [];

	return (
		<section className={s.page}>
			<header className={s.header}>
				<div>
					<h1 className={s.title}>Проекты</h1>
					<p className={s.subtitle}>
						Описание, темы и задачи каждого проекта — в одном месте.
					</p>
				</div>
				<button
					type="button"
					className={s.newBtn}
					onClick={() => setCreating(true)}
				>
					+ Новый проект
				</button>
			</header>

			<div className={s.filters}>
				{FILTERS.map((f) => (
					<button
						key={f.value}
						type="button"
						aria-pressed={filter === f.value}
						className={`${s.chip} ${filter === f.value ? s.chipActive : ""}`}
						onClick={() => setFilter(f.value)}
					>
						{f.label}
					</button>
				))}
			</div>

			{projects.isPending ? (
				<div className={s.empty}>Загрузка…</div>
			) : projects.isError ? (
				<div className={s.empty}>Не удалось загрузить проекты</div>
			) : list.length === 0 ? (
				<div className={s.empty}>
					{EMPTY_TEXT[filter]}
					{filter !== "archived" && (
						<button
							type="button"
							className={s.linkBtn}
							onClick={() => setCreating(true)}
						>
							Создать проект
						</button>
					)}
				</div>
			) : (
				<ul className={s.grid}>
					{list.map((project) => {
						const { total, done, overdue } = project.tasks;
						const excerpt = descriptionExcerpt(project.summary);
						return (
							<li key={project.id} className={s.card}>
								<Link to={`/projects/${project.id}`} className={s.cardLink}>
									<span className={s.cardTop}>
										<span
											className={s.mark}
											style={{ background: PROJECT_COLOR_VALUE[project.color] }}
											aria-hidden="true"
										/>
										<span className={s.cardName}>{project.name}</span>
									</span>
									{excerpt && <span className={s.cardExcerpt}>{excerpt}</span>}
									<span className={s.cardMeta}>
										<span
											className={`${s.status} ${s[`status_${project.status}`]}`}
										>
											{PROJECT_STATUS_LABEL[project.status]}
										</span>
										{overdue > 0 && (
											<span className={s.overdue}>Просрочено: {overdue}</span>
										)}
									</span>
									<span className={s.progress}>
										<span className={s.progressText}>
											{total === 0 ? "Задач пока нет" : `${done} из ${total}`}
										</span>
										<span className={s.bar} aria-hidden="true">
											<span
												className={s.barFill}
												style={{
													width: total ? `${(done / total) * 100}%` : 0,
													background: PROJECT_COLOR_VALUE[project.color],
												}}
											/>
										</span>
									</span>
								</Link>
								<button
									type="button"
									className={s.more}
									aria-label={`Действия: ${project.name}`}
									onClick={(e) =>
										setMenu({
											project,
											anchor: anchorFromElement(e.currentTarget),
										})
									}
								>
									<DotsIcon />
								</button>
							</li>
						);
					})}
				</ul>
			)}

			<ContextMenu.Root
				open={menu !== null}
				anchor={menu?.anchor ?? null}
				onOpenChange={(open) => !open && setMenu(null)}
				label={menu?.project.name}
			>
				{menu && (
					<>
						<ContextMenu.Item onSelect={() => setEditingId(menu.project.id)}>
							Изменить
						</ContextMenu.Item>
						<ContextMenu.Item
							onSelect={() =>
								setArchived(menu.project, menu.project.status !== "archived")
							}
						>
							{menu.project.status === "archived"
								? "Вернуть из архива"
								: "В архив"}
						</ContextMenu.Item>
						<ContextMenu.Item danger onSelect={() => setDeleting(menu.project)}>
							Удалить
						</ContextMenu.Item>
					</>
				)}
			</ContextMenu.Root>

			<ProjectFormDialog
				open={creating || (editingId !== null && editing.data !== undefined)}
				project={editingId ? (editing.data ?? null) : null}
				isPending={createProject.isPending || updateProject.isPending}
				serverErrors={serverErrors}
				onSubmit={submit}
				onClose={closeForm}
			/>

			<ConfirmDialog
				open={deleting !== null}
				title="Удалить проект?"
				description={
					deleting
						? `«${deleting.name}» будет удалён вместе с темами и задачами${
								deleting.tasks.total > 0 ? ` (${deleting.tasks.total})` : ""
							}. Отменить это нельзя. Если проект просто больше не нужен — его можно убрать в архив.`
						: undefined
				}
				onConfirm={() => {
					if (!deleting) return;
					deleteProject.mutate(deleting.id, {
						onSuccess: () =>
							toast({ title: "Проект удалён", variant: "success" }),
						onError: () =>
							toast({ title: "Не удалось удалить проект", variant: "error" }),
					});
					setDeleting(null);
				}}
				onCancel={() => setDeleting(null)}
			/>
		</section>
	);
}
