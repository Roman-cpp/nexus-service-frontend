import { Dialog } from "@roman-cpp/nexus-ui-kit";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "@/core/toast";
import { useCalendarStore } from "@/entities/calendar";
import {
	type BirthdayOccurrence,
	formatAge,
	useBirthdays,
} from "@/entities/contact";
import {
	addDays,
	type EventFieldsDTO,
	type EventItem,
	formatDayMonth,
	formatEventTime,
	fromDayKey,
	useEventMutations,
	useEventRange,
} from "@/entities/event";
import { EventFormModal } from "@/features/event/event-form";
import { fieldViolations } from "@/shared/lib";
import c from "./CalendarPage.module.css";

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

const MONTHS = [
	"Январь",
	"Февраль",
	"Март",
	"Апрель",
	"Май",
	"Июнь",
	"Июль",
	"Август",
	"Сентябрь",
	"Октябрь",
	"Ноябрь",
	"Декабрь",
];

const GRID_CELLS = 42;

/** Сколько мероприятий видно в ячейке; остальные — «+N». */
const MAX_DAY_CHIPS = 2;

/** Стабильная ссылка, пока мероприятия грузятся: она в зависимостях useMemo. */
const NO_EVENTS: EventItem[] = [];
const NO_BIRTHDAYS: BirthdayOccurrence[] = [];

function CakeIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M2.5 13.5h11v-4a1.5 1.5 0 00-1.5-1.5H4a1.5 1.5 0 00-1.5 1.5z" />
			<path d="M2.5 10.5c1 .8 2 .8 3 0s2-.8 3 0 2 .8 3 0 1.5-.6 2 0M8 8V5.5M8 4a1 1 0 01-1-1c0-.6 1-1.8 1-1.8S9 2.4 9 3a1 1 0 01-1 1z" />
		</svg>
	);
}

/** Фильтр списка замечаний по тому, прошёл день или ещё нет. */
type NoteFilter = "all" | "upcoming" | "past";
type CalendarViewMode = "month" | "year";

const FILTER_OPTIONS: { value: NoteFilter; label: string }[] = [
	{ value: "all", label: "Все" },
	{ value: "upcoming", label: "Предстоящие" },
	{ value: "past", label: "Прошедшие" },
];

const EMPTY_TEXT: Record<NoteFilter, string> = {
	all: "В этом месяце пока нет замечаний",
	upcoming: "В этом месяце нет предстоящих замечаний",
	past: "В этом месяце нет прошедших замечаний",
};

const VIEW_OPTIONS: { value: CalendarViewMode; label: string }[] = [
	{ value: "month", label: "Месяц" },
	{ value: "year", label: "Год" },
];

/** Ключ дня в формате YYYY-MM-DD — по нему хранятся замечания. */
function toDayKey(date: Date): string {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Сегодняшний день ещё не прошёл, поэтому попадает в предстоящие.
 * Сравнение строк корректно: у ISO-дат лексикографический порядок совпадает
 * с хронологическим.
 */
function isPastDay(dayKey: string, todayKey: string): boolean {
	return dayKey < todayKey;
}

function matchesFilter(isPast: boolean, filter: NoteFilter): boolean {
	return filter === "all" || (filter === "past") === isPast;
}

function isSameDay(a: Date, b: Date): boolean {
	return toDayKey(a) === toDayKey(b);
}

/**
 * 42 дня сетки месяца: неделя начинается с понедельника, поэтому в начале и в
 * конце добавляются дни соседних месяцев.
 */
function buildMonthGrid(year: number, month: number): Date[] {
	const firstDay = new Date(year, month, 1);
	const shift = (firstDay.getDay() + 6) % 7;
	const gridStart = new Date(year, month, 1 - shift);

	return Array.from(
		{ length: GRID_CELLS },
		(_, i) =>
			new Date(
				gridStart.getFullYear(),
				gridStart.getMonth(),
				gridStart.getDate() + i,
			),
	);
}

/**
 * Мероприятия по дням сетки. Многодневное попадает в каждый свой день —
 * но только в пределах сетки, иначе годовой отпуск разворачивался бы в
 * сотни ключей ради 42 ячеек.
 */
function groupEventsByDay(
	events: EventItem[],
	from: string,
	to: string,
): Record<string, EventItem[]> {
	const byDay: Record<string, EventItem[]> = {};
	for (const event of events) {
		const last = event.endsOn < to ? event.endsOn : to;
		for (
			let day = event.startsOn > from ? event.startsOn : from;
			day <= last;
			day = addDays(day, 1)
		) {
			byDay[day] ??= [];
			byDay[day].push(event);
		}
	}
	return byDay;
}

/** Подпись плашки: время — только в день начала, дальше мероприятие «идёт». */
function chipTime(event: EventItem, dayKey: string): string | null {
	if (dayKey !== event.startsOn) return null;
	return event.startTime;
}

function formatFullDate(date: Date): string {
	return `${date.getDate()} ${MONTHS[date.getMonth()].toLowerCase()} ${date.getFullYear()}`;
}

function ChevronLeftIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M10 3L5 8l5 5" />
		</svg>
	);
}

function ChevronRightIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M6 3l5 5-5 5" />
		</svg>
	);
}

function NoteGlyph() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M3.5 2.5h9a1 1 0 011 1v9a1 1 0 01-1 1h-9a1 1 0 01-1-1v-9a1 1 0 011-1z" />
			<path d="M5.5 6h5M5.5 8.5h5M5.5 11h3" />
		</svg>
	);
}

export function CalendarPage() {
	const today = useMemo(() => new Date(), []);

	const [viewDate, setViewDate] = useState(
		() => new Date(today.getFullYear(), today.getMonth(), 1),
	);

	const [editingDay, setEditingDay] = useState<Date | null>(null);
	const [draft, setDraft] = useState("");
	const [viewMode, setViewMode] = useState<CalendarViewMode>("month");

	// по умолчанию показываются предстоящие: календарь открывают, чтобы увидеть,
	// что впереди. Фильтр переживает переключение месяцев — пользователь выбирает
	// режим просмотра, а не свойство конкретного месяца
	const [noteFilter, setNoteFilter] = useState<NoteFilter>("upcoming");

	const todayKey = useMemo(() => toDayKey(today), [today]);

	const year = viewDate.getFullYear();
	const month = viewDate.getMonth();

	const grid = useMemo(() => buildMonthGrid(year, month), [year, month]);

	// В помесячном виде запрашивается вся сетка, а не только месяц:
	// дни соседних месяцев тоже видны.
	const range = useMemo(
		() =>
			viewMode === "month"
				? {
						from: toDayKey(grid[0]),
						to: toDayKey(grid[GRID_CELLS - 1]),
					}
				: {
						from: `${year}-01-01`,
						to: `${year}-12-31`,
					},
		[grid, viewMode, year],
	);

	const { notesByDate: notes, saveNote, deleteNote } = useCalendarStore(range);

	const { data: events = NO_EVENTS } = useEventRange(range.from, range.to);
	const { data: birthdays = NO_BIRTHDAYS } = useBirthdays(range.from, range.to);
	const birthdaysByDay = useMemo(() => {
		const byDay: Record<string, BirthdayOccurrence[]> = {};
		for (const b of birthdays) {
			byDay[b.date] ??= [];
			byDay[b.date].push(b);
		}
		return byDay;
	}, [birthdays]);
	const monthBirthdays = useMemo(() => {
		const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
		return birthdays.filter((b) => b.date.startsWith(prefix));
	}, [birthdays, year, month]);
	const eventsByDay = useMemo(
		() =>
			viewMode === "month"
				? groupEventsByDay(events, range.from, range.to)
				: ({} as Record<string, EventItem[]>),
		[events, range, viewMode],
	);

	/** Мероприятия, задевающие текущий месяц, — для списка под сеткой. */
	const monthEvents = useMemo(() => {
		const monthStart = toDayKey(new Date(year, month, 1));
		const monthEnd = toDayKey(new Date(year, month + 1, 0));
		return events.filter(
			(e) => e.endsOn >= monthStart && e.startsOn <= monthEnd,
		);
	}, [events, year, month]);

	const { createEvent } = useEventMutations();
	/** День, на который создаётся мероприятие; null — форма закрыта. */
	const [eventFormDay, setEventFormDay] = useState<string | null>(null);
	const [eventFormErrors, setEventFormErrors] = useState<
		Record<string, string>
	>({});

	/** Замечания текущего месяца — для списка под сеткой. */
	const monthNotes = useMemo(
		() =>
			grid
				.filter((date) => date.getMonth() === month && notes[toDayKey(date)])
				.map((date) => {
					const key = toDayKey(date);
					return {
						date,
						key,
						text: notes[key],
						isPast: isPastDay(key, todayKey),
					};
				}),
		[grid, month, notes, todayKey],
	);

	/** Счётчики на чипах считаются по всему месяцу, а не по видимому списку:
	 *  иначе выбранный фильтр обнулял бы соседние. */
	const counts = useMemo(() => {
		const past = monthNotes.filter((note) => note.isPast).length;
		return {
			all: monthNotes.length,
			past,
			upcoming: monthNotes.length - past,
		};
	}, [monthNotes]);

	const visibleNotes = useMemo(
		() => monthNotes.filter((note) => matchesFilter(note.isPast, noteFilter)),
		[monthNotes, noteFilter],
	);

	const yearMonths = useMemo(
		() =>
			MONTHS.map((name, index) => {
				const monthNo = String(index + 1).padStart(2, "0");
				const prefix = `${year}-${monthNo}-`;
				const startsOn = `${year}-${monthNo}-01`;
				const endsOn = toDayKey(new Date(year, index + 1, 0));
				const notesCount = Object.keys(notes).filter((d) =>
					d.startsWith(prefix),
				).length;
				const birthdaysCount = birthdays.filter((b) =>
					b.date.startsWith(prefix),
				).length;
				const eventsCount = events.filter(
					(e) => e.endsOn >= startsOn && e.startsOn <= endsOn,
				).length;
				const isCurrentMonth =
					year === today.getFullYear() && index === today.getMonth();
				const grid = buildMonthGrid(year, index);
				return {
					index,
					name,
					notesCount,
					birthdaysCount,
					eventsCount,
					isCurrentMonth,
					grid,
				};
			}),
		[year, notes, birthdays, events, today],
	);

	const handlePrev = () =>
		setViewDate(
			viewMode === "month"
				? new Date(year, month - 1, 1)
				: new Date(year - 1, month, 1),
		);
	const handleNext = () =>
		setViewDate(
			viewMode === "month"
				? new Date(year, month + 1, 1)
				: new Date(year + 1, month, 1),
		);
	const handleToday = () =>
		setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));

	const handleOpenDay = (date: Date) => {
		setEditingDay(date);
		setDraft(notes[toDayKey(date)] ?? "");
	};

	const handleCloseDay = () => {
		setEditingDay(null);
		setDraft("");
	};

	const handleSaveNote = () => {
		if (!editingDay) return;

		const date = toDayKey(editingDay);
		const text = draft.trim();

		// пустой текст сервер не примет — это удаление замечания
		if (text) {
			saveNote({ date, text });
		} else if (notes[date]) {
			deleteNote(date);
		}

		handleCloseDay();
	};

	const handleDeleteNote = () => {
		if (!editingDay) return;

		deleteNote(toDayKey(editingDay));
		handleCloseDay();
	};

	const hasNote = editingDay ? Boolean(notes[toDayKey(editingDay)]) : false;
	const editingKey = editingDay ? toDayKey(editingDay) : null;
	const editingEvents = editingKey ? (eventsByDay[editingKey] ?? []) : [];
	const editingBirthdays = editingKey ? (birthdaysByDay[editingKey] ?? []) : [];

	/**
	 * Из окна дня — в форму мероприятия. Два окна разом не открываем, поэтому
	 * окно дня закрывается; набранное замечание при этом сохраняется, а не
	 * теряется молча.
	 */
	const handleAddEvent = () => {
		if (!editingKey) return;
		if (draft.trim() !== (notes[editingKey] ?? "")) handleSaveNote();
		else handleCloseDay();
		setEventFormErrors({});
		setEventFormDay(editingKey);
	};

	const handleCreateEvent = (dto: EventFieldsDTO) => {
		setEventFormErrors({});
		createEvent.mutate(dto, {
			onSuccess: () => {
				setEventFormDay(null);
				toast({ title: "Мероприятие добавлено", variant: "success" });
			},
			onError: (err) => setEventFormErrors(fieldViolations(err)),
		});
	};

	return (
		<>
			<div className={c.toolbar}>
				<div className={c.monthTitle}>
					{viewMode === "month" ? (
						<>
							{MONTHS[month]}
							<span className={c.monthYear}>{year}</span>
						</>
					) : (
						<>
							Год
							<span className={c.monthYear}>{year}</span>
						</>
					)}
				</div>

				<div className={c.toolbarActions}>
					<div className={c.viewSwitch}>
						{VIEW_OPTIONS.map((option) => (
							<button
								key={option.value}
								type="button"
								className={`${c.viewBtn} ${viewMode === option.value ? c.viewBtnActive : ""}`}
								onClick={() => {
									setViewMode(option.value);
									setEditingDay(null);
								}}
								aria-pressed={viewMode === option.value}
							>
								{option.label}
							</button>
						))}
					</div>
					<button
						type="button"
						className={c.iconBtn}
						onClick={handlePrev}
						aria-label={
							viewMode === "month" ? "Предыдущий месяц" : "Предыдущий год"
						}
					>
						<ChevronLeftIcon />
					</button>
					<button type="button" className={c.todayBtn} onClick={handleToday}>
						Сегодня
					</button>
					<button
						type="button"
						className={c.iconBtn}
						onClick={handleNext}
						aria-label={viewMode === "month" ? "Следующий месяц" : "Следующий год"}
					>
						<ChevronRightIcon />
					</button>
				</div>
			</div>

			{viewMode === "month" ? (
				<>
					<div className={c.calendarCard}>
						<div className={c.weekdayRow}>
							{WEEKDAYS.map((weekday) => (
								<div key={weekday} className={c.weekday}>
									{weekday}
								</div>
							))}
						</div>

						<div className={c.grid}>
							{grid.map((date) => {
								const key = toDayKey(date);
								const note = notes[key];
								const dayEvents = eventsByDay[key] ?? [];
								const dayBirthdays = birthdaysByDay[key] ?? [];
								// дни рождения не вытесняют мероприятия целиком: в ячейке
								// сначала они, но место под плашки общее
								const chipBudget = Math.max(
									0,
									MAX_DAY_CHIPS - dayBirthdays.length,
								);
								const hiddenCount =
									Math.max(0, dayBirthdays.length - MAX_DAY_CHIPS) +
									Math.max(0, dayEvents.length - chipBudget);
								const isCurrentMonth = date.getMonth() === month;
								const isToday = isSameDay(date, today);
								const isWeekend = date.getDay() === 0 || date.getDay() === 6;
								// день остаётся кликабельным, отфильтрованное замечание просто
								// уходит на второй план
								const isFilteredOut =
									Boolean(note) &&
									!matchesFilter(isPastDay(key, todayKey), noteFilter);

								return (
									<button
										key={key}
										type="button"
										className={[
											c.day,
											isCurrentMonth ? "" : c.dayOutside,
											isToday ? c.dayToday : "",
											isWeekend ? c.dayWeekend : "",
											note ? c.dayWithNote : "",
											isFilteredOut ? c.dayFilteredOut : "",
										]
											.filter(Boolean)
											.join(" ")}
										onClick={() => handleOpenDay(date)}
										aria-label={[
											formatFullDate(date),
											note,
											dayBirthdays.length > 0 &&
												`дни рождения: ${dayBirthdays.map((b) => b.name).join(", ")}`,
											dayEvents.length > 0 &&
												`мероприятия: ${dayEvents.map((e) => e.title).join(", ")}`,
										]
											.filter(Boolean)
											.join(" — ")}
									>
										<span className={c.dayNumber}>{date.getDate()}</span>
										{note && <span className={c.dayNote}>{note}</span>}
										{dayBirthdays.slice(0, MAX_DAY_CHIPS).map((b) => (
											<span key={b.contactId} className={c.dayBirthday}>
												<CakeIcon />
												{b.name}
											</span>
										))}
										{dayEvents.slice(0, chipBudget).map((event) => {
											const time = chipTime(event, key);
											return (
												<span
													key={event.id}
													className={[
														c.dayEvent,
														key !== event.startsOn ? c.dayEventContinued : "",
														c[`dayEvent_${event.status}`] ?? "",
													]
														.filter(Boolean)
														.join(" ")}
												>
													{time && (
														<span className={c.dayEventTime}>{time}</span>
													)}
													{event.title}
												</span>
											);
										})}
										{hiddenCount > 0 && (
											<span className={c.dayMore}>+{hiddenCount}</span>
										)}
										{dayEvents.length + dayBirthdays.length > 0 && (
											<span className={c.dayDots} aria-hidden="true">
												{dayBirthdays.slice(0, 2).map((b) => (
													<span key={b.contactId} className={c.dayDotBirthday} />
												))}
												{dayEvents
													.slice(0, 3 - Math.min(2, dayBirthdays.length))
													.map((event) => (
														<span key={event.id} className={c.dayDot} />
													))}
											</span>
										)}
									</button>
								);
							})}
						</div>
					</div>
				</>
			) : (
				<div className={c.yearCard}>
					<div className={c.yearGrid}>
						{yearMonths.map((item) => (
							<button
								key={item.index}
								type="button"
								className={`${c.yearMonth} ${item.isCurrentMonth ? c.yearMonthCurrent : ""}`}
								onClick={() => {
									setViewDate(new Date(year, item.index, 1));
									setViewMode("month");
								}}
							>
								<span className={c.yearMonthTitle}>{item.name}</span>
								<span className={c.yearMonthCalendar}>
									<span className={c.yearWeekdays}>
										{WEEKDAYS.map((weekday) => (
											<span key={`${item.index}-${weekday}`}>{weekday}</span>
										))}
									</span>
									<span className={c.yearDays}>
										{item.grid.map((date) => (
											<span
												key={toDayKey(date)}
												className={`${c.yearDay} ${date.getMonth() === item.index ? "" : c.yearDayOutside} ${isSameDay(date, today) ? c.yearDayToday : ""}`}
											>
												{date.getDate()}
											</span>
										))}
									</span>
								</span>
								<span className={c.yearMeta}>
									{item.eventsCount > 0 && (
										<span className={c.yearMetaItem}>
											События: {item.eventsCount}
										</span>
									)}
									{item.birthdaysCount > 0 && (
										<span className={c.yearMetaItem}>
											ДР: {item.birthdaysCount}
										</span>
									)}
									{item.notesCount > 0 && (
										<span className={c.yearMetaItem}>
											Заметки: {item.notesCount}
										</span>
									)}
									{item.eventsCount + item.birthdaysCount + item.notesCount ===
										0 && (
										<span className={c.yearMetaMuted}>Нет записей</span>
									)}
								</span>
							</button>
						))}
					</div>
				</div>
			)}

			{viewMode === "month" && monthBirthdays.length > 0 && (
				<>
					<div className={c.sectionLabel}>Дни рождения месяца</div>
					<div className={c.card}>
						{monthBirthdays.map((b) => {
							const date = fromDayKey(b.date);
							return (
								<Link
									key={`${b.contactId}-${b.date}`}
									to={`/contacts/${b.contactId}`}
									className={`${c.noteRow} ${c.eventRow} ${b.date < todayKey ? c.noteRowPast : ""}`}
								>
									<span className={`${c.noteDate} ${c.birthdayDate}`}>
										<span className={c.noteDay}>{date.getDate()}</span>
										<span className={c.noteWeekday}>
											{WEEKDAYS[(date.getDay() + 6) % 7]}
										</span>
									</span>
									<span className={c.eventInfo}>
										<span className={c.eventTitle}>{b.name}</span>
										<span className={c.eventMeta}>
											{b.turns !== null
												? `Исполняется ${formatAge(b.turns)}`
												: "День рождения"}
										</span>
									</span>
								</Link>
							);
						})}
					</div>
				</>
			)}

			{viewMode === "month" && monthEvents.length > 0 && (
				<>
					<div className={c.sectionLabel}>Мероприятия месяца</div>
					<div className={c.card}>
						{monthEvents.map((event) => {
							const start = fromDayKey(event.startsOn);
							return (
								<Link
									key={event.id}
									to={`/events/${event.id}`}
									className={`${c.noteRow} ${c.eventRow} ${event.endsOn < todayKey ? c.noteRowPast : ""}`}
								>
									<span className={c.noteDate}>
										<span className={c.noteDay}>{start.getDate()}</span>
										<span className={c.noteWeekday}>
											{WEEKDAYS[(start.getDay() + 6) % 7]}
										</span>
									</span>
									<span className={c.eventInfo}>
										<span
											className={`${c.eventTitle} ${event.status === "cancelled" ? c.eventTitleCancelled : ""}`}
										>
											{event.title}
										</span>
										<span className={c.eventMeta}>
											{event.startsOn !== event.endsOn
												? `до ${formatDayMonth(event.endsOn)}`
												: formatEventTime(event)}
											{event.place && ` · ${event.place}`}
										</span>
									</span>
								</Link>
							);
						})}
					</div>
				</>
			)}

			{viewMode === "month" && (
				<>
					<div className={c.sectionLabel}>Замечания месяца</div>

					<div className={c.filterRow}>
						{FILTER_OPTIONS.map((option) => (
							<button
								key={option.value}
								type="button"
								className={`${c.chip} ${noteFilter === option.value ? c.chipActive : ""}`}
								onClick={() => setNoteFilter(option.value)}
								aria-pressed={noteFilter === option.value}
							>
								{option.label}
								<span className={c.chipCount}>{counts[option.value]}</span>
							</button>
						))}
					</div>

					{visibleNotes.length === 0 ? (
						<div className={c.emptyState}>
							<span className={c.emptyIcon}>
								<NoteGlyph />
							</span>
							{EMPTY_TEXT[noteFilter]}
						</div>
					) : (
						<div className={c.card}>
							{visibleNotes.map(({ date, key, text, isPast }) => (
								<button
									key={key}
									type="button"
									className={`${c.noteRow} ${isPast ? c.noteRowPast : ""}`}
									onClick={() => handleOpenDay(date)}
								>
									<span className={c.noteDate}>
										<span className={c.noteDay}>{date.getDate()}</span>
										<span className={c.noteWeekday}>
											{WEEKDAYS[(date.getDay() + 6) % 7]}
										</span>
									</span>
									<span className={c.noteText}>{text}</span>
								</button>
							))}
						</div>
					)}
				</>
			)}

			<Dialog.Root
				open={editingDay !== null}
				onOpenChange={handleCloseDay}
				width={360}
			>
				<Dialog.Header>
					<Dialog.Title>
						{editingDay ? formatFullDate(editingDay) : ""}
					</Dialog.Title>
					<Dialog.Close />
				</Dialog.Header>

				<Dialog.Body className={c.dayDialogBody}>
					{editingBirthdays.length > 0 && (
						<ul className={c.dayEvents}>
							{editingBirthdays.map((b) => (
								<li key={b.contactId}>
									<Link
										to={`/contacts/${b.contactId}`}
										className={`${c.dayEventLink} ${c.dayBirthdayLink}`}
									>
										<span className={c.dayEventLinkTime}>
											<CakeIcon />
										</span>
										<span className={c.dayEventLinkTitle}>
											{b.name}
											{b.turns !== null && ` — ${formatAge(b.turns)}`}
										</span>
									</Link>
								</li>
							))}
						</ul>
					)}
					{editingEvents.length > 0 && (
						<ul className={c.dayEvents}>
							{editingEvents.map((event) => (
								<li key={event.id}>
									<Link to={`/events/${event.id}`} className={c.dayEventLink}>
										<span className={c.dayEventLinkTime}>
											{editingKey === event.startsOn
												? formatEventTime(event)
												: "Продолжается"}
										</span>
										<span
											className={`${c.dayEventLinkTitle} ${event.status === "cancelled" ? c.eventTitleCancelled : ""}`}
										>
											{event.title}
										</span>
									</Link>
								</li>
							))}
						</ul>
					)}
					<button
						type="button"
						className={c.addEventBtn}
						onClick={handleAddEvent}
					>
						+ Мероприятие на этот день
					</button>
					<textarea
						className={c.noteInput}
						placeholder="Замечание на этот день..."
						value={draft}
						onChange={(e) => setDraft(e.target.value)}
						rows={5}
						// biome-ignore lint/a11y/noAutofocus: поле — единственное действие в окне
						autoFocus
					/>
				</Dialog.Body>

				<Dialog.Footer>
					{hasNote && (
						<button
							type="button"
							className={c.deleteBtn}
							onClick={handleDeleteNote}
						>
							Удалить
						</button>
					)}
					<button
						type="button"
						className={c.cancelBtn}
						onClick={handleCloseDay}
					>
						Отмена
					</button>
					<button type="button" className={c.saveBtn} onClick={handleSaveNote}>
						Сохранить
					</button>
				</Dialog.Footer>
			</Dialog.Root>

			<EventFormModal
				open={eventFormDay !== null}
				defaultDate={eventFormDay ?? undefined}
				isPending={createEvent.isPending}
				serverErrors={eventFormErrors}
				onSubmit={handleCreateEvent}
				onClose={() => setEventFormDay(null)}
			/>
		</>
	);
}
