import {
	anchorFromElement,
	ConfirmDialog,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { type DragEvent, type KeyboardEvent, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "@/core/toast";
import {
	byPosition,
	formatDueOn,
	isOverdue,
	PROJECT_TASK_PRIORITY_LABEL,
	PROJECT_TASK_PRIORITY_OPTIONS,
	PROJECT_TASK_TITLE_MAX,
	PROJECT_TOPIC_NAME_MAX,
	type ProjectTaskItem,
	type ProjectTaskPriority,
	type ProjectTaskStatus,
	type ProjectTopic,
	todayDayKey,
	useProjectBoard,
} from "@/entities/project";
import { TASK_STATUS_OPTIONS } from "@/entities/task";
import { DeleteTopicDialog } from "@/features/project/delete-topic";
import { MoveItemDialog } from "@/features/project/move-item";
import { fieldViolations } from "@/shared/lib";
import { NO_TOPIC, readCollapsed, writeCollapsed } from "../../lib/collapsed";
import s from "./ProjectBoard.module.css";

const ALL = "__all__";

type Drag = { kind: "task" | "topic"; id: string } | null;

/**
 * Куда упадёт перетаскиваемое. targetId null — в конец группы (пустая тема,
 * свободное место под строками).
 */
type DropHint =
	| { kind: "task"; group: string; targetId: string | null; before: boolean }
	| { kind: "topic"; targetId: string; before: boolean }
	| null;

interface Group {
	key: string;
	topic: ProjectTopic | null;
	/** Все задачи группы по порядку — для счётчика и соседей при переносе. */
	tasks: ProjectTaskItem[];
}

function topicOf(group: string): string | null {
	return group === NO_TOPIC ? null : group;
}

/** Сосед, после которого встать, если бросить рядом с targetId. */
function afterFor<T extends { id: string }>(
	ordered: T[],
	movedId: string,
	targetId: string | null,
	before: boolean,
): string | null | undefined {
	const list = ordered.filter((item) => item.id !== movedId);
	if (targetId === null) return list.at(-1)?.id ?? null;
	if (targetId === movedId) return undefined;
	if (!before) return targetId;
	const index = list.findIndex((item) => item.id === targetId);
	return index > 0 ? list[index - 1].id : null;
}

function DotsIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="3.5" cy="8" r="1.2" />
			<circle cx="8" cy="8" r="1.2" />
			<circle cx="12.5" cy="8" r="1.2" />
		</svg>
	);
}

/**
 * Задачи проекта по темам: блоки тем со счётчиком «выполнено / всего»,
 * внизу «Без темы». Галочка, быстрое добавление, перетаскивание задач и
 * тем; на телефоне вместо перетаскивания — «Переместить…» в меню.
 */
export function ProjectBoard({ projectId }: { projectId: string }) {
	const board = useProjectBoard(projectId);
	const topics = [...(board.topics.data ?? [])].sort(byPosition);
	const tasks = board.tasks.data ?? [];
	const today = todayDayKey();

	const [hideDone, setHideDone] = useState(true);
	const [status, setStatus] = useState<ProjectTaskStatus | typeof ALL>(ALL);
	const [priority, setPriority] = useState<ProjectTaskPriority | typeof ALL>(
		ALL,
	);
	const [collapsed, setCollapsed] = useState(() => readCollapsed(projectId));

	const [drag, setDrag] = useState<Drag>(null);
	const [hint, setHint] = useState<DropHint>(null);

	const [taskMenu, setTaskMenu] = useState<{
		task: ProjectTaskItem;
		anchor: ContextMenuAnchor;
	} | null>(null);
	const [topicMenu, setTopicMenu] = useState<{
		topic: ProjectTopic;
		anchor: ContextMenuAnchor;
	} | null>(null);
	const [movingTask, setMovingTask] = useState<ProjectTaskItem | null>(null);
	const [movingTopic, setMovingTopic] = useState<ProjectTopic | null>(null);
	const [deletingTopic, setDeletingTopic] = useState<ProjectTopic | null>(null);
	const [deletingTask, setDeletingTask] = useState<ProjectTaskItem | null>(
		null,
	);
	const [renaming, setRenaming] = useState<string | null>(null);
	const [addingTopic, setAddingTopic] = useState(false);

	const groups: Group[] = [
		...topics.map((topic) => ({ key: topic.id, topic })),
		{ key: NO_TOPIC, topic: null },
	].map(({ key, topic }) => ({
		key,
		topic,
		tasks: tasks
			.filter((task) => (task.topicId ?? NO_TOPIC) === key)
			.sort(byPosition),
	}));

	// «Готово» в фильтре статуса сильнее «Скрыть выполненные»
	const visible = (task: ProjectTaskItem) =>
		(status === ALL
			? !(hideDone && task.status === "done")
			: task.status === status) &&
		(priority === ALL || task.priority === priority);

	function toggleCollapsed(key: string) {
		const next = new Set(collapsed);
		if (next.has(key)) next.delete(key);
		else next.add(key);
		setCollapsed(next);
		writeCollapsed(projectId, next);
	}

	function moveTask(id: string, group: string, afterId: string | null) {
		board.moveTask.mutate({ id, dto: { topicId: topicOf(group), afterId } });
	}

	function moveTopic(id: string, afterId: string | null) {
		board.moveTopic.mutate({ id, afterId });
	}

	// ── перетаскивание ──

	function endDrag() {
		setDrag(null);
		setHint(null);
	}

	function startDrag(e: DragEvent, kind: "task" | "topic", id: string) {
		e.stopPropagation();
		e.dataTransfer.effectAllowed = "move";
		// без данных Firefox перетаскивание не начинает
		e.dataTransfer.setData("text/plain", id);
		setDrag({ kind, id });
	}

	function overRow(e: DragEvent, group: string, targetId: string) {
		if (drag?.kind !== "task") return;
		e.preventDefault();
		e.stopPropagation();
		const rect = e.currentTarget.getBoundingClientRect();
		const before = e.clientY < rect.top + rect.height / 2;
		setHint({ kind: "task", group, targetId, before });
	}

	function overGroup(e: DragEvent, group: string) {
		if (drag?.kind === "task") {
			e.preventDefault();
			// над строкой подсказку уже поставила строка
			if ((e.target as Element).closest("[data-task-row]")) return;
			setHint({ kind: "task", group, targetId: null, before: false });
		}
	}

	function overTopic(e: DragEvent, topicId: string) {
		if (drag?.kind !== "topic") return;
		e.preventDefault();
		const rect = e.currentTarget.getBoundingClientRect();
		const before = e.clientY < rect.top + Math.min(rect.height / 2, 40);
		setHint({ kind: "topic", targetId: topicId, before });
	}

	function drop(e: DragEvent) {
		e.preventDefault();
		if (drag && hint?.kind === "task" && drag.kind === "task") {
			const group = groups.find((g) => g.key === hint.group);
			const afterId = group
				? afterFor(group.tasks, drag.id, hint.targetId, hint.before)
				: undefined;
			// бросили туда же, где лежала, — запрос незачем
			const current = groups.find((g) => g.tasks.some((t) => t.id === drag.id));
			const index = current?.tasks.findIndex((t) => t.id === drag.id) ?? -1;
			const currentAfter = index > 0 ? current?.tasks[index - 1].id : null;
			const unchanged = current?.key === hint.group && afterId === currentAfter;
			if (afterId !== undefined && !unchanged) {
				moveTask(drag.id, hint.group, afterId);
			}
		}
		if (drag && hint?.kind === "topic" && drag.kind === "topic") {
			const afterId = afterFor(topics, drag.id, hint.targetId, hint.before);
			if (afterId !== undefined) moveTopic(drag.id, afterId);
		}
		endDrag();
	}

	// ── темы ──

	function createTopic(name: string, failed: () => void) {
		board.createTopic.mutate(name, {
			onSuccess: () => setAddingTopic(false),
			onError: (err) => {
				failed();
				toast({
					title: fieldViolations(err).name ?? "Не удалось создать тему",
					variant: "error",
				});
			},
		});
	}

	function renameTopic(topic: ProjectTopic, name: string, failed: () => void) {
		board.renameTopic.mutate(
			{ id: topic.id, name },
			{
				onSuccess: () => setRenaming(null),
				onError: (err) => {
					failed();
					toast({
						title: fieldViolations(err).name ?? "Не удалось переименовать тему",
						variant: "error",
					});
				},
			},
		);
	}

	if (board.topics.isPending || board.tasks.isPending) {
		return <div className={s.state}>Загрузка задач…</div>;
	}
	if (board.topics.isError || board.tasks.isError) {
		return <div className={s.state}>Не удалось загрузить задачи</div>;
	}

	return (
		<section className={s.board}>
			<div className={s.filters}>
				<button
					type="button"
					className={`${s.chip} ${hideDone && status === ALL ? s.chipActive : ""}`}
					aria-pressed={hideDone}
					disabled={status !== ALL}
					onClick={() => setHideDone(!hideDone)}
				>
					Скрыть выполненные
				</button>
				<label className={s.filter}>
					<span>Статус</span>
					<select
						value={status}
						onChange={(e) => setStatus(e.target.value as typeof status)}
					>
						<option value={ALL}>Любой</option>
						{TASK_STATUS_OPTIONS.map((o) => (
							<option key={o.value} value={o.value}>
								{o.label}
							</option>
						))}
					</select>
				</label>
				<label className={s.filter}>
					<span>Приоритет</span>
					<select
						value={priority}
						onChange={(e) => setPriority(e.target.value as typeof priority)}
					>
						<option value={ALL}>Любой</option>
						{PROJECT_TASK_PRIORITY_OPTIONS.map((o) => (
							<option key={o.value} value={o.value}>
								{o.label}
							</option>
						))}
					</select>
				</label>
			</div>

			{groups.map((group) => {
				const isCollapsed = collapsed.has(group.key);
				const shown = group.tasks.filter(visible);
				const done = group.tasks.filter((t) => t.status === "done").length;
				const topic = group.topic;
				const topicHint =
					topic && hint?.kind === "topic" && hint.targetId === topic.id
						? hint.before
							? s.dropBefore
							: s.dropAfter
						: "";
				const groupHint =
					hint?.kind === "task" &&
					hint.group === group.key &&
					hint.targetId === null
						? s.dropEnd
						: "";

				return (
					// biome-ignore lint/a11y/noStaticElementInteractions: зона броска при перетаскивании; с клавиатуры то же делает «Переместить…»
					<div
						key={group.key}
						className={`${s.topic} ${topicHint} ${groupHint} ${topic && drag?.id === topic.id ? s.dragging : ""}`}
						onDragOver={(e) => {
							if (topic) overTopic(e, topic.id);
							overGroup(e, group.key);
						}}
						onDrop={drop}
					>
						<div className={s.topicHeader}>
							<button
								type="button"
								className={s.collapse}
								aria-expanded={!isCollapsed}
								aria-label={isCollapsed ? "Развернуть" : "Свернуть"}
								onClick={() => toggleCollapsed(group.key)}
							>
								<svg
									viewBox="0 0 16 16"
									aria-hidden="true"
									className={isCollapsed ? s.chevronCollapsed : ""}
								>
									<path d="M4 6l4 4 4-4" />
								</svg>
							</button>

							{topic && renaming === topic.id ? (
								<NameInput
									initial={topic.name}
									maxLength={PROJECT_TOPIC_NAME_MAX}
									label="Название темы"
									onSubmit={(name, failed) => renameTopic(topic, name, failed)}
									onCancel={() => setRenaming(null)}
								/>
							) : (
								// biome-ignore lint/a11y/noStaticElementInteractions: тема перетаскивается за заголовок; с клавиатуры — «Переместить…»
								<span
									className={`${s.topicName} ${topic ? s.topicDraggable : s.topicNone}`}
									draggable={topic !== null}
									onDragStart={(e) => topic && startDrag(e, "topic", topic.id)}
									onDragEnd={endDrag}
								>
									{topic ? topic.name : "Без темы"}
								</span>
							)}

							<span className={s.counter}>
								{done} / {group.tasks.length}
							</span>

							{topic && (
								<button
									type="button"
									className={s.more}
									aria-label={`Действия: ${topic.name}`}
									onClick={(e) =>
										setTopicMenu({
											topic,
											anchor: anchorFromElement(e.currentTarget),
										})
									}
								>
									<DotsIcon />
								</button>
							)}
						</div>

						{!isCollapsed && (
							<div className={s.rows}>
								{shown.map((task) => {
									const overdue = isOverdue(task, today);
									const rowHint =
										hint?.kind === "task" && hint.targetId === task.id
											? hint.before
												? s.rowDropBefore
												: s.rowDropAfter
											: "";
									return (
										// biome-ignore lint/a11y/noStaticElementInteractions: строка перетаскивается мышью; с клавиатуры — «Переместить…»
										<div
											key={task.id}
											data-task-row
											className={`${s.row} ${rowHint} ${drag?.id === task.id ? s.dragging : ""}`}
											draggable
											onDragStart={(e) => startDrag(e, "task", task.id)}
											onDragEnd={endDrag}
											onDragOver={(e) => overRow(e, group.key, task.id)}
										>
											<input
												type="checkbox"
												className={s.check}
												checked={task.status === "done"}
												aria-label={`Выполнено: ${task.title}`}
												onChange={(e) =>
													board.updateTask.mutate({
														id: task.id,
														dto: { status: e.target.checked ? "done" : "todo" },
													})
												}
											/>
											<Link
												to={`/projects/${projectId}/tasks/${task.id}`}
												className={`${s.title} ${task.status === "done" ? s.titleDone : ""}`}
												draggable={false}
											>
												{task.title}
												{task.status === "in_progress" && (
													<span className={s.inProgress} title="В работе">
														в работе
													</span>
												)}
											</Link>
											{task.priority !== "normal" && (
												<span
													className={`${s.priority} ${task.priority === "high" ? s.priorityHigh : s.priorityLow}`}
												>
													{PROJECT_TASK_PRIORITY_LABEL[task.priority]}
												</span>
											)}
											{task.dueOn && (
												<span
													className={`${s.due} ${overdue ? s.dueOverdue : ""}`}
													title={overdue ? "Срок прошёл" : "Срок"}
												>
													{formatDueOn(task.dueOn)}
												</span>
											)}
											<button
												type="button"
												className={s.more}
												aria-label={`Действия: ${task.title}`}
												onClick={(e) =>
													setTaskMenu({
														task,
														anchor: anchorFromElement(e.currentTarget),
													})
												}
											>
												<DotsIcon />
											</button>
										</div>
									);
								})}

								{shown.length === 0 && (
									<div className={s.empty}>
										{group.tasks.length === 0
											? "Задач нет"
											: done === group.tasks.length &&
													hideDone &&
													status === ALL
												? "Все задачи выполнены"
												: "Под фильтр ничего не подходит"}
									</div>
								)}

								<QuickAdd
									onAdd={(title, restore) =>
										board.createTask.mutate(
											{ title, topicId: topicOf(group.key) },
											{
												onError: () => {
													restore();
													toast({
														title: "Не удалось добавить задачу",
														variant: "error",
													});
												},
											},
										)
									}
								/>
							</div>
						)}
					</div>
				);
			})}

			{addingTopic ? (
				<div className={s.newTopic}>
					<NameInput
						initial=""
						maxLength={PROJECT_TOPIC_NAME_MAX}
						label="Название новой темы"
						placeholder="Например, Бэкенд"
						onSubmit={createTopic}
						onCancel={() => setAddingTopic(false)}
					/>
				</div>
			) : (
				<button
					type="button"
					className={s.addTopic}
					onClick={() => setAddingTopic(true)}
				>
					+ Тема
				</button>
			)}

			<ContextMenu.Root
				open={taskMenu !== null}
				anchor={taskMenu?.anchor ?? null}
				onOpenChange={(open) => !open && setTaskMenu(null)}
				label={taskMenu?.task.title}
			>
				{taskMenu && (
					<>
						<ContextMenu.Item onSelect={() => setMovingTask(taskMenu.task)}>
							Переместить…
						</ContextMenu.Item>
						<ContextMenu.Item
							danger
							onSelect={() => setDeletingTask(taskMenu.task)}
						>
							Удалить
						</ContextMenu.Item>
					</>
				)}
			</ContextMenu.Root>

			<ContextMenu.Root
				open={topicMenu !== null}
				anchor={topicMenu?.anchor ?? null}
				onOpenChange={(open) => !open && setTopicMenu(null)}
				label={topicMenu?.topic.name}
			>
				{topicMenu && (
					<>
						<ContextMenu.Item onSelect={() => setRenaming(topicMenu.topic.id)}>
							Переименовать
						</ContextMenu.Item>
						{topics.length > 1 && (
							<ContextMenu.Item
								onSelect={() => setMovingTopic(topicMenu.topic)}
							>
								Переместить…
							</ContextMenu.Item>
						)}
						<ContextMenu.Item
							danger
							onSelect={() => setDeletingTopic(topicMenu.topic)}
						>
							Удалить
						</ContextMenu.Item>
					</>
				)}
			</ContextMenu.Root>

			<MoveItemDialog
				item={movingTask}
				groups={groups.map((g) => ({
					value: g.key,
					label: g.topic ? g.topic.name : "Без темы",
				}))}
				initialGroup={movingTask?.topicId ?? NO_TOPIC}
				siblings={(key) => groups.find((g) => g.key === key)?.tasks ?? []}
				onConfirm={(group, afterId) => {
					if (movingTask) moveTask(movingTask.id, group, afterId);
					setMovingTask(null);
				}}
				onClose={() => setMovingTask(null)}
			/>

			<MoveItemDialog
				item={movingTopic && { id: movingTopic.id, title: movingTopic.name }}
				siblings={() => topics.map((t) => ({ id: t.id, title: t.name }))}
				onConfirm={(_group, afterId) => {
					if (movingTopic) moveTopic(movingTopic.id, afterId);
					setMovingTopic(null);
				}}
				onClose={() => setMovingTopic(null)}
			/>

			<DeleteTopicDialog
				topic={deletingTopic}
				tasksCount={
					deletingTopic
						? tasks.filter((t) => t.topicId === deletingTopic.id).length
						: 0
				}
				isPending={board.deleteTopic.isPending}
				onConfirm={(withTasks) =>
					deletingTopic &&
					board.deleteTopic.mutate(
						{ id: deletingTopic.id, withTasks },
						{
							onSuccess: () => {
								setDeletingTopic(null);
								toast({ title: "Тема удалена", variant: "success" });
							},
							onError: () =>
								toast({ title: "Не удалось удалить тему", variant: "error" }),
						},
					)
				}
				onClose={() => setDeletingTopic(null)}
			/>

			<ConfirmDialog
				open={deletingTask !== null}
				title="Удалить задачу?"
				description={
					deletingTask
						? `«${deletingTask.title}» будет удалена безвозвратно.`
						: undefined
				}
				onConfirm={() => {
					if (deletingTask) board.deleteTask.mutate(deletingTask.id);
					setDeletingTask(null);
				}}
				onCancel={() => setDeletingTask(null)}
			/>
		</section>
	);
}

/**
 * «+ Задача» внизу темы: название и Enter, остальное — на странице задачи.
 * Поле очищается сразу и остаётся в фокусе — следующую задачу можно
 * набирать без паузы; при ошибке набранное возвращается.
 */
function QuickAdd({
	onAdd,
}: {
	onAdd: (title: string, restore: () => void) => void;
}) {
	const [title, setTitle] = useState("");

	function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
		if (e.key === "Escape") {
			setTitle("");
			e.currentTarget.blur();
		}
		if (e.key !== "Enter") return;
		const trimmed = title.trim();
		if (!trimmed) return;
		setTitle("");
		onAdd(trimmed, () => setTitle(trimmed));
	}

	return (
		<input
			className={s.quickAdd}
			value={title}
			maxLength={PROJECT_TASK_TITLE_MAX}
			placeholder="+ Задача"
			aria-label="Новая задача"
			onChange={(e) => setTitle(e.target.value)}
			onKeyDown={onKeyDown}
		/>
	);
}

/** Название темы на месте: Enter — сохранить, Escape или уход — отмена. */
function NameInput({
	initial,
	maxLength,
	label,
	placeholder,
	onSubmit,
	onCancel,
}: {
	initial: string;
	maxLength: number;
	label: string;
	placeholder?: string;
	onSubmit: (name: string, failed: () => void) => void;
	onCancel: () => void;
}) {
	const [value, setValue] = useState(initial);
	// Enter уже отправил — уход фокуса после него ничего не делает
	const sent = useRef(false);

	function finish(submit: boolean) {
		if (sent.current) return;
		const name = value.trim();
		if (submit && name && name !== initial) {
			sent.current = true;
			// ошибка — поле остаётся, можно поправить и отправить снова
			onSubmit(name, () => {
				sent.current = false;
			});
		} else if (!submit || !name || name === initial) {
			onCancel();
		}
	}

	return (
		<input
			className={s.nameInput}
			value={value}
			maxLength={maxLength}
			placeholder={placeholder}
			aria-label={label}
			// biome-ignore lint/a11y/noAutofocus: поле появляется по явному действию «Переименовать» / «+ Тема»
			autoFocus
			onFocus={(e) => e.currentTarget.select()}
			onChange={(e) => setValue(e.target.value)}
			onBlur={() => finish(true)}
			onKeyDown={(e) => {
				if (e.key === "Escape") finish(false);
				if (e.key === "Enter") finish(true);
			}}
		/>
	);
}
