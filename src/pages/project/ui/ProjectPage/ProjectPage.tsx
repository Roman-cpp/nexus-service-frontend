import { ConfirmDialog } from "@roman-cpp/nexus-ui-kit";
import { Markdown, MarkdownEditor } from "@roman-cpp/nexus-ui-kit/markdown";
import { isAxiosError } from "axios";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router";
import { toast } from "@/core/toast";
import {
	PROJECT_COLOR_VALUE,
	PROJECT_DESCRIPTION_MAX,
	PROJECT_STATUS_LABEL,
	PROJECT_STATUS_OPTIONS,
	type Project,
	useProject,
	useProjectMutations,
} from "@/entities/project";
import { ProjectFormDialog } from "@/features/project/project-form";
import { fieldViolations } from "@/shared/lib";
import { ProjectBoard } from "@/widgets/project-board";
import s from "./ProjectPage.module.css";

/** /projects/:id — шапка, описание и задачи по темам. */
export function ProjectPage() {
	const { id = "" } = useParams();
	const project = useProject(id);

	return (
		<div className={s.page}>
			<Link to="/projects" className={s.back}>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M10 3.5L5.5 8l4.5 4.5" />
				</svg>
				Проекты
			</Link>

			{project.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{project.isError && (
				<div className={s.emptyState}>
					{isAxiosError(project.error) && project.error.response?.status === 404
						? "Проект не найден — возможно, его удалили."
						: "Не удалось загрузить проект"}
				</div>
			)}
			{project.data && (
				<>
					<ProjectHeader project={project.data} />
					{/* key: другой проект — свежий черновик описания */}
					<ProjectDescription key={project.data.id} project={project.data} />
					<ProjectBoard projectId={project.data.id} />
				</>
			)}
		</div>
	);
}

function ProjectHeader({ project }: { project: Project }) {
	const navigate = useNavigate();
	const { updateProject, deleteProject } = useProjectMutations();
	const [editing, setEditing] = useState(false);
	const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
	const [confirmDelete, setConfirmDelete] = useState(false);
	const { total, done, overdue } = project.tasks;
	const archived = project.status === "archived";

	function setStatus(status: Project["status"]) {
		updateProject.mutate(
			{ id: project.id, dto: { status } },
			{
				onError: () =>
					toast({ title: "Не удалось сменить статус", variant: "error" }),
			},
		);
	}

	return (
		<section className={s.card}>
			{archived && (
				<div className={s.archived}>
					Проект в архиве — в общем списке его не видно.
					<button
						type="button"
						className={s.linkBtn}
						onClick={() => setStatus("active")}
					>
						Вернуть из архива
					</button>
				</div>
			)}

			<div className={s.titleRow}>
				<h1 className={s.title}>
					<span
						className={s.mark}
						style={{ background: PROJECT_COLOR_VALUE[project.color] }}
						aria-hidden="true"
					/>
					{project.name}
				</h1>
				<div className={s.actions}>
					<button
						type="button"
						className={s.btn}
						onClick={() => setEditing(true)}
					>
						Изменить
					</button>
					{!archived && (
						<button
							type="button"
							className={s.btn}
							onClick={() => setStatus("archived")}
						>
							В архив
						</button>
					)}
					<button
						type="button"
						className={`${s.btn} ${s.btnDanger}`}
						onClick={() => setConfirmDelete(true)}
					>
						Удалить
					</button>
				</div>
			</div>

			{/* статус — одно нажатие, как у задачи */}
			<fieldset className={s.statuses} aria-label="Статус проекта">
				{PROJECT_STATUS_OPTIONS.map((option) => (
					<button
						key={option.value}
						type="button"
						aria-pressed={project.status === option.value}
						className={`${s.statusChip} ${project.status === option.value ? s.statusChipActive : ""}`}
						onClick={() =>
							project.status !== option.value && setStatus(option.value)
						}
					>
						{option.label}
					</button>
				))}
				{archived && (
					<span className={`${s.statusChip} ${s.statusChipActive}`}>
						{PROJECT_STATUS_LABEL.archived}
					</span>
				)}
			</fieldset>

			<div className={s.progress}>
				<span className={s.progressText}>
					{total === 0 ? "Задач пока нет" : `Выполнено ${done} из ${total}`}
					{overdue > 0 && (
						<span className={s.overdue}> · просрочено {overdue}</span>
					)}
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
			</div>

			<ProjectFormDialog
				open={editing}
				project={project}
				isPending={updateProject.isPending}
				serverErrors={serverErrors}
				onSubmit={(values) =>
					updateProject.mutate(
						{ id: project.id, dto: values },
						{
							onSuccess: () => {
								setEditing(false);
								setServerErrors({});
							},
							onError: (err) => {
								const fields = fieldViolations(err);
								setServerErrors(fields);
								if (Object.keys(fields).length === 0) {
									toast({
										title: "Не удалось сохранить проект",
										variant: "error",
									});
								}
							},
						},
					)
				}
				onClose={() => {
					setEditing(false);
					setServerErrors({});
				}}
			/>

			<ConfirmDialog
				open={confirmDelete}
				title="Удалить проект?"
				description={`«${project.name}» будет удалён вместе с темами и задачами${
					total > 0 ? ` (${total})` : ""
				}. Отменить это нельзя.`}
				onConfirm={() =>
					deleteProject.mutate(project.id, {
						onSuccess: () => {
							toast({ title: "Проект удалён", variant: "success" });
							navigate("/projects", { replace: true });
						},
						onError: () => {
							setConfirmDelete(false);
							toast({ title: "Не удалось удалить проект", variant: "error" });
						},
					})
				}
				onCancel={() => setConfirmDelete(false)}
			/>
		</section>
	);
}

/**
 * Описание под шапкой: длинное сворачивается до нескольких строк. Правка —
 * на месте, как описание задачи: «Сохранить» / «Отмена», Ctrl+S и вопрос
 * при уходе с несохранённым.
 */
function ProjectDescription({ project }: { project: Project }) {
	const { updateProject } = useProjectMutations();
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState(project.description);
	const [error, setError] = useState<string | null>(null);
	const [confirmCancel, setConfirmCancel] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const [overflows, setOverflows] = useState(false);
	const contentRef = useRef<HTMLDivElement>(null);

	const trimmed = draft.trim();
	const dirty = editing && trimmed !== project.description;
	const tooLong = trimmed.length > PROJECT_DESCRIPTION_MAX;
	const canSave = dirty && !tooLong && !updateProject.isPending;

	// «Показать полностью» — только если текст правда не влез
	// biome-ignore lint/correctness/useExhaustiveDependencies: после правки блок текста монтируется заново — наблюдать нужно уже его
	useLayoutEffect(() => {
		const el = contentRef.current;
		if (!el || expanded) return;
		const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
		check();
		const observer = new ResizeObserver(check);
		observer.observe(el);
		return () => observer.disconnect();
	}, [expanded, editing]);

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
		setDraft(project.description);
		setError(null);
		setEditing(true);
	}

	function stopEditing() {
		setEditing(false);
		setConfirmCancel(false);
		setError(null);
	}

	function save() {
		if (!canSave) return;
		updateProject.mutate(
			{ id: project.id, dto: { description: trimmed } },
			{
				onSuccess: () => setEditing(false),
				onError: (err) => {
					const fields = fieldViolations(err);
					setError(fields.description ?? null);
					if (!fields.description) {
						toast({ title: "Не удалось сохранить описание", variant: "error" });
					}
				},
			},
		);
	}

	return (
		<section className={s.descriptionCard}>
			<div className={s.descriptionHeader}>
				<span className={s.descriptionTitle}>Описание</span>
				{editing ? (
					<div className={s.actions}>
						<button
							type="button"
							className={s.btn}
							onClick={() => (dirty ? setConfirmCancel(true) : stopEditing())}
							disabled={updateProject.isPending}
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
							{updateProject.isPending ? "Сохраняем…" : "Сохранить"}
						</button>
					</div>
				) : (
					project.description && (
						<button type="button" className={s.linkBtn} onClick={startEditing}>
							Изменить
						</button>
					)
				)}
			</div>

			{editing ? (
				<>
					<MarkdownEditor
						value={draft}
						onChange={setDraft}
						onSave={save}
						placeholder="Что за проект: цель, контекст, договорённости — в Markdown"
						height="auto"
						className={s.editor}
						aria-label="Описание проекта"
					/>
					{(error || tooLong) && (
						<p className={s.fieldError} role="alert">
							{error ?? `Описание длиннее ${PROJECT_DESCRIPTION_MAX} символов`}
						</p>
					)}
				</>
			) : project.description ? (
				<>
					<div
						ref={contentRef}
						className={`${s.description} ${expanded ? "" : s.descriptionClamped}`}
					>
						<Markdown content={project.description} />
					</div>
					{(overflows || expanded) && (
						<button
							type="button"
							className={s.expand}
							onClick={() => setExpanded(!expanded)}
						>
							{expanded ? "Свернуть" : "Показать полностью"}
						</button>
					)}
				</>
			) : (
				<div className={s.descriptionEmpty}>
					Описания пока нет.
					<button type="button" className={s.linkBtn} onClick={startEditing}>
						Добавить
					</button>
				</div>
			)}

			<ConfirmDialog
				open={confirmCancel}
				title="Отменить правку?"
				description="Изменения в описании пропадут."
				confirmLabel="Отменить правку"
				cancelLabel="Продолжить"
				onConfirm={stopEditing}
				onCancel={() => setConfirmCancel(false)}
			/>

			<ConfirmDialog
				open={blocker.state === "blocked"}
				title="Уйти без сохранения?"
				description="Изменения в описании пропадут."
				confirmLabel="Уйти"
				cancelLabel="Остаться"
				onConfirm={() => blocker.proceed?.()}
				onCancel={() => blocker.reset?.()}
			/>
		</section>
	);
}
