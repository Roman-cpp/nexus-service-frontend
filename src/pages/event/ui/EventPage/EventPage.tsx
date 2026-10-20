import { MarkdownEditor } from "@roman-cpp/nexus-ui-kit/markdown";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "@/core/toast";
import {
	EVENT_STATUS_LABELS,
	EVENT_STATUSES,
	type EventDetails,
	type EventFieldsDTO,
	eventMapUrl,
	formatEventWhen,
	useEvent,
	useEventMutations,
} from "@/entities/event";
import { catalogKeys } from "@/entities/fileshares/catalog";
import { fileshareKeys } from "@/entities/fileshares/file";
import { DeleteEventDialog } from "@/features/event/delete-event";
import { EventFormModal } from "@/features/event/event-form";
import { PushHint } from "@/features/push-notifications";
import { fieldViolations, useDebouncedCallback } from "@/shared/lib";
import { EventFiles } from "@/widgets/event-files";
import s from "./EventPage.module.css";

/** Пауза в наборе, после которой заметка сохраняется. */
const NOTE_AUTOSAVE_DELAY = 800;

export function EventPage() {
	const { id = "" } = useParams();
	const event = useEvent(id);

	return (
		<>
			<Link to="/events" className={s.back}>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M10 3.5L5.5 8l4.5 4.5" />
				</svg>
				Мероприятия
			</Link>

			{event.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{event.isError && (
				<div className={s.emptyState}>
					{isAxiosError(event.error) && event.error.response?.status === 404
						? "Мероприятие не найдено — возможно, его удалили."
						: "Не удалось загрузить мероприятие"}
				</div>
			)}
			{/* key: другое мероприятие — свежий черновик заметки */}
			{event.data && <EventView key={event.data.id} event={event.data} />}
		</>
	);
}

function EventView({ event }: { event: EventDetails }) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { updateEvent, deleteEvent } = useEventMutations();

	const [editOpen, setEditOpen] = useState(false);
	const [editErrors, setEditErrors] = useState<Record<string, string>>({});
	const [deleteOpen, setDeleteOpen] = useState(false);

	const mapUrl = eventMapUrl(event);

	function handleEdit(dto: EventFieldsDTO) {
		setEditErrors({});
		updateEvent.mutate(
			{ id: event.id, dto },
			{
				onSuccess: () => setEditOpen(false),
				onError: (err) => {
					const fields = fieldViolations(err);
					setEditErrors(fields);
					if (Object.keys(fields).length === 0) {
						toast({ title: "Не удалось сохранить", variant: "error" });
					}
				},
			},
		);
	}

	function handleDelete(deleteFiles: boolean) {
		deleteEvent.mutate(
			{ id: event.id, deleteFiles },
			{
				onSuccess: () => {
					if (deleteFiles) {
						queryClient.invalidateQueries({ queryKey: fileshareKeys.all });
						queryClient.invalidateQueries({ queryKey: catalogKeys.all });
					}
					toast({ title: "Мероприятие удалено", variant: "success" });
					navigate("/events", { replace: true });
				},
			},
		);
	}

	return (
		<>
			<section className={s.card}>
				<div className={s.titleRow}>
					<h1
						className={`${s.title} ${event.status === "cancelled" ? s.titleCancelled : ""}`}
					>
						{event.title}
					</h1>
					<div className={s.titleActions}>
						<button
							type="button"
							className={s.btn}
							onClick={() => {
								setEditErrors({});
								setEditOpen(true);
							}}
						>
							Изменить
						</button>
						<button
							type="button"
							className={`${s.btn} ${s.btnDanger}`}
							onClick={() => setDeleteOpen(true)}
						>
							Удалить
						</button>
					</div>
				</div>

				<dl className={s.facts}>
					<dt>Когда</dt>
					<dd>{formatEventWhen(event)}</dd>
					{(event.place || mapUrl) && (
						<>
							<dt>Где</dt>
							<dd>
								{event.place || "Ссылка"}
								{mapUrl && (
									<a
										className={s.mapLink}
										href={mapUrl}
										target="_blank"
										rel="noopener noreferrer"
									>
										{event.placeUrl ? "Открыть ссылку" : "На карте"}
									</a>
								)}
							</dd>
						</>
					)}
				</dl>

				<fieldset className={s.statuses} aria-label="Статус">
					{EVENT_STATUSES.map((status) => (
						<button
							key={status}
							type="button"
							aria-pressed={event.status === status}
							className={`${s.statusChip} ${event.status === status ? s.statusChipActive : ""}`}
							onClick={() =>
								event.status !== status &&
								updateEvent.mutate(
									{ id: event.id, dto: { status } },
									{
										onError: () =>
											toast({
												title: "Не удалось сменить статус",
												variant: "error",
											}),
									},
								)
							}
						>
							{EVENT_STATUS_LABELS[status]}
						</button>
					))}
				</fieldset>

				<EventReminders event={event} />
			</section>

			<NoteEditor eventId={event.id} initial={event.note} />

			<EventFiles event={event} />

			<EventFormModal
				open={editOpen}
				initial={event}
				isPending={updateEvent.isPending}
				serverErrors={editErrors}
				onSubmit={handleEdit}
				onClose={() => setEditOpen(false)}
			/>

			<DeleteEventDialog
				event={deleteOpen ? event : null}
				isPending={deleteEvent.isPending}
				onConfirm={handleDelete}
				onClose={() => setDeleteOpen(false)}
			/>
		</>
	);
}

const DAY = 24 * 60;

/**
 * Варианты напоминаний. У мероприятия на весь день счёт идёт от 09:00 его
 * дня, поэтому «за 15 минут» там бессмысленно — свой набор.
 */
const TIMED_PRESETS = [
	{ offset: 0, label: "В момент начала" },
	{ offset: 15, label: "За 15 мин" },
	{ offset: 60, label: "За час" },
	{ offset: 180, label: "За 3 часа" },
	{ offset: DAY, label: "За день" },
	{ offset: 7 * DAY, label: "За неделю" },
];
const ALL_DAY_PRESETS = [
	{ offset: 0, label: "В тот же день, 09:00" },
	{ offset: DAY, label: "За день" },
	{ offset: 2 * DAY, label: "За 2 дня" },
	{ offset: 7 * DAY, label: "За неделю" },
];

/** Подпись для напоминания не из набора (заведено через API или в другом режиме). */
function offsetLabel(offset: number): string {
	if (offset % DAY === 0) return `За ${offset / DAY} дн.`;
	if (offset % 60 === 0) return `За ${offset / 60} ч`;
	return `За ${offset} мин`;
}

/**
 * Напоминания: переключатели «за час», «за день»… Каждое нажатие сразу
 * сохраняется — как статус, без кнопки «Сохранить».
 */
function EventReminders({ event }: { event: EventDetails }) {
	const { updateEvent } = useEventMutations();
	const presets = event.startTime === null ? ALL_DAY_PRESETS : TIMED_PRESETS;
	// заведённые не из набора тоже видны — иначе их нельзя было бы снять
	const extra = event.reminders
		.filter((offset) => !presets.some((p) => p.offset === offset))
		.map((offset) => ({ offset, label: offsetLabel(offset) }));

	const toggle = (offset: number) => {
		const next = event.reminders.includes(offset)
			? event.reminders.filter((o) => o !== offset)
			: [...event.reminders, offset].sort((a, b) => a - b);
		updateEvent.mutate(
			{ id: event.id, dto: { reminders: next } },
			{
				onError: (err) => {
					const message = fieldViolations(err).reminders;
					toast({
						title: message ?? "Не удалось сохранить напоминание",
						variant: "error",
					});
				},
			},
		);
	};

	return (
		<div className={s.reminders}>
			<div className={s.remindersRow}>
				<span className={s.remindersLabel}>Напомнить</span>
				<fieldset className={s.statuses} aria-label="Напоминания">
					{[...presets, ...extra].map(({ offset, label }) => {
						const on = event.reminders.includes(offset);
						return (
							<button
								key={offset}
								type="button"
								aria-pressed={on}
								className={`${s.reminderChip} ${on ? s.reminderChipActive : ""}`}
								onClick={() => toggle(offset)}
								disabled={updateEvent.isPending}
							>
								{on && (
									<svg viewBox="0 0 16 16" aria-hidden="true">
										<path d="M4 7a4 4 0 018 0v3l1 2H3l1-2z" />
										<path d="M6.5 13.5a1.5 1.5 0 003 0" />
									</svg>
								)}
								{label}
							</button>
						);
					})}
				</fieldset>
			</div>
			{event.reminders.length > 0 && <PushHint />}
		</div>
	);
}

type SaveState = "idle" | "pending" | "saved" | "error";

/**
 * Заметка с автосохранением. Черновик живёт здесь, а не в кеше запроса:
 * ответ сервера на сохранение не должен перетирать то, что пользователь
 * успел допечатать за время запроса.
 */
function NoteEditor({
	eventId,
	initial,
}: {
	eventId: string;
	initial: string;
}) {
	const { updateEvent } = useEventMutations();
	const [draft, setDraft] = useState(initial);
	const [saveState, setSaveState] = useState<SaveState>("idle");

	const autosave = useDebouncedCallback((note: string) => {
		setSaveState("pending");
		updateEvent.mutate(
			{ id: eventId, dto: { note } },
			{
				onSuccess: () => setSaveState("saved"),
				onError: () => {
					setSaveState("error");
					toast({ title: "Не удалось сохранить заметку", variant: "error" });
				},
			},
		);
	}, NOTE_AUTOSAVE_DELAY);

	// ушли со страницы посреди паузы — дописываем, а не теряем набранное.
	// Зависимость — flush, а не весь autosave: объект пересоздаётся каждый
	// рендер, и эффект сбрасывал бы паузу на каждом нажатии клавиши.
	const { flush } = autosave;
	useEffect(() => flush, [flush]);

	return (
		<section className={s.noteCard}>
			<div className={s.noteHeader}>
				<span className={s.noteTitle}>Заметка</span>
				<span className={s.saveState} aria-live="polite">
					{saveState === "pending" && "Сохраняется…"}
					{saveState === "saved" && "Сохранено"}
					{saveState === "error" && "Не сохранено"}
				</span>
			</div>
			<MarkdownEditor
				value={draft}
				onChange={(next) => {
					setDraft(next);
					autosave.call(next);
				}}
				placeholder="Программа, что взять с собой, с кем встретиться…"
				height={280}
			/>
		</section>
	);
}
