import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "@/core/toast";
import {
	addDays,
	EVENT_STATUS_LABELS,
	type EventFieldsDTO,
	type EventItem,
	formatDayBadge,
	formatDayMonth,
	formatEventTime,
	formatMonth,
	needsAttendanceMark,
	todayKey,
	useEventList,
	useEventMutations,
} from "@/entities/event";
import { EventFormModal } from "@/features/event/event-form";
import { fieldViolations } from "@/shared/lib";
import s from "./EventsPage.module.css";

type Tab = "upcoming" | "past";

interface Group {
	key: string;
	label: string;
	events: EventItem[];
}

/**
 * Группы ленты. В «Предстоящих» сначала то, что идёт прямо сейчас
 * (многодневное, начавшееся раньше сегодня), дальше — по месяцам начала.
 */
function groupEvents(events: EventItem[], today: string, tab: Tab): Group[] {
	const groups: Group[] = [];
	const byKey = new Map<string, Group>();

	for (const e of events) {
		const ongoing = tab === "upcoming" && e.startsOn < today;
		const key = ongoing ? "now" : e.startsOn.slice(0, 7);
		let group = byKey.get(key);
		if (!group) {
			group = {
				key,
				label: ongoing ? "Сейчас идёт" : formatMonth(e.startsOn),
				events: [],
			};
			byKey.set(key, group);
			groups.push(group);
		}
		group.events.push(e);
	}

	// «Сейчас» всегда первым: сервер сортирует по дате начала, и такие
	// мероприятия и так в начале, но месяц у них может совпасть с текущим
	return groups.sort((a, b) =>
		a.key === "now" ? -1 : b.key === "now" ? 1 : 0,
	);
}

export function EventsPage() {
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const tab: Tab = searchParams.get("tab") === "past" ? "past" : "upcoming";

	// «Сегодня» — по часам браузера: сервер не знает пояса пользователя
	const today = useMemo(() => todayKey(), []);
	const params =
		tab === "upcoming"
			? { from: today, order: "asc" as const }
			: { to: addDays(today, -1), order: "desc" as const };

	const list = useEventList(params);
	const { createEvent, updateEvent } = useEventMutations();

	const [formOpen, setFormOpen] = useState(false);
	const [formErrors, setFormErrors] = useState<Record<string, string>>({});

	const events = useMemo(
		() => list.data?.pages.flatMap((p) => p.data) ?? [],
		[list.data],
	);
	const groups = useMemo(
		() => groupEvents(events, today, tab),
		[events, today, tab],
	);

	function handleCreate(dto: EventFieldsDTO) {
		setFormErrors({});
		createEvent.mutate(dto, {
			onSuccess: (created) => {
				setFormOpen(false);
				navigate(`/events/${created.id}`);
			},
			onError: (err) => setFormErrors(fieldViolations(err)),
		});
	}

	function markAttendance(e: EventItem, attended: boolean) {
		updateEvent.mutate(
			{ id: e.id, dto: { status: attended ? "attended" : "cancelled" } },
			{
				onError: () =>
					toast({ title: "Не удалось сохранить", variant: "error" }),
			},
		);
	}

	return (
		<>
			<div className={s.header}>
				<div className={s.tabs} role="tablist" aria-label="Мероприятия">
					{(["upcoming", "past"] as const).map((t) => (
						<button
							key={t}
							type="button"
							role="tab"
							aria-selected={tab === t}
							className={`${s.tab} ${tab === t ? s.tabActive : ""}`}
							onClick={() =>
								setSearchParams(t === "past" ? { tab: "past" } : {})
							}
						>
							{t === "upcoming" ? "Предстоящие" : "Прошедшие"}
						</button>
					))}
				</div>
				<button
					type="button"
					className={s.newBtn}
					onClick={() => {
						setFormErrors({});
						setFormOpen(true);
					}}
				>
					+ Новое мероприятие
				</button>
			</div>

			{list.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{list.isError && (
				<div className={s.emptyState}>Не удалось загрузить мероприятия</div>
			)}
			{list.isSuccess && events.length === 0 && (
				<div className={s.emptyState}>
					{tab === "upcoming"
						? "Впереди ничего не запланировано. Добавьте мероприятие — оно появится и в календаре."
						: "Прошедших мероприятий пока нет"}
				</div>
			)}

			{groups.map((group) => (
				<section key={group.key} className={s.group}>
					<div className={s.sectionLabel}>{group.label}</div>
					<ul className={s.card}>
						{group.events.map((e) => (
							<EventRow
								key={e.id}
								event={e}
								askAttendance={needsAttendanceMark(e, today)}
								onMark={(attended) => markAttendance(e, attended)}
							/>
						))}
					</ul>
				</section>
			))}

			{list.hasNextPage && (
				<button
					type="button"
					className={s.moreBtn}
					onClick={() => list.fetchNextPage()}
					disabled={list.isFetchingNextPage}
				>
					{list.isFetchingNextPage ? "Загрузка…" : "Показать ещё"}
				</button>
			)}

			<EventFormModal
				open={formOpen}
				isPending={createEvent.isPending}
				serverErrors={formErrors}
				onSubmit={handleCreate}
				onClose={() => setFormOpen(false)}
			/>
		</>
	);
}

function EventRow({
	event,
	askAttendance,
	onMark,
}: {
	event: EventItem;
	askAttendance: boolean;
	onMark: (attended: boolean) => void;
}) {
	const badge = formatDayBadge(event.startsOn);
	const multiDay = event.startsOn !== event.endsOn;
	const cancelled = event.status === "cancelled";

	return (
		<li className={`${s.row} ${cancelled ? s.rowCancelled : ""}`}>
			<Link to={`/events/${event.id}`} className={s.rowLink}>
				<span className={s.badge}>
					<span className={s.badgeDay}>{badge.day}</span>
					<span className={s.badgeWeekday}>{badge.weekday}</span>
				</span>
				<span className={s.info}>
					<span className={s.title}>{event.title}</span>
					<span className={s.meta}>
						{multiDay
							? `${formatDayMonth(event.startsOn)} — ${formatDayMonth(event.endsOn)}`
							: formatEventTime(event)}
						{multiDay && event.startTime && `, с ${event.startTime}`}
						{event.place && ` · ${event.place}`}
					</span>
				</span>
				{event.filesCount > 0 && (
					<span className={s.files} title="Прикреплённые файлы">
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M10.5 4.5l-4.8 4.8a1.4 1.4 0 002 2l5-5a2.8 2.8 0 00-4-4l-5 5a4.2 4.2 0 006 6l4.3-4.3" />
						</svg>
						{event.filesCount}
					</span>
				)}
				<span className={`${s.status} ${s[`status_${event.status}`]}`}>
					{EVENT_STATUS_LABELS[event.status]}
				</span>
			</Link>

			{askAttendance && (
				<div className={s.attendance}>
					<span>Вы были на мероприятии?</span>
					<button
						type="button"
						className={s.markBtn}
						onClick={() => onMark(true)}
					>
						Был
					</button>
					<button
						type="button"
						className={s.markBtn}
						onClick={() => onMark(false)}
					>
						Не был
					</button>
				</div>
			)}
		</li>
	);
}
