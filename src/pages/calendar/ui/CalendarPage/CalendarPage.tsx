import { useMemo, useState } from "react";
import { useCalendarStore } from "@/entities/calendar";
import { Dialog } from "@/shared/ui-kit/overlays";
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

/** Фильтр списка замечаний по тому, прошёл день или ещё нет. */
type NoteFilter = "all" | "upcoming" | "past";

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

	// по умолчанию показываются предстоящие: календарь открывают, чтобы увидеть,
	// что впереди. Фильтр переживает переключение месяцев — пользователь выбирает
	// режим просмотра, а не свойство конкретного месяца
	const [noteFilter, setNoteFilter] = useState<NoteFilter>("upcoming");

	const todayKey = useMemo(() => toDayKey(today), [today]);

	const year = viewDate.getFullYear();
	const month = viewDate.getMonth();

	const grid = useMemo(() => buildMonthGrid(year, month), [year, month]);

	// запрашивается вся сетка, а не месяц: дни соседних месяцев тоже видны
	const range = useMemo(
		() => ({
			from: toDayKey(grid[0]),
			to: toDayKey(grid[GRID_CELLS - 1]),
		}),
		[grid],
	);

	const { notesByDate: notes, saveNote, deleteNote } = useCalendarStore(range);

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

	const handlePrevMonth = () => setViewDate(new Date(year, month - 1, 1));
	const handleNextMonth = () => setViewDate(new Date(year, month + 1, 1));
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

	return (
		<>
			<div className={c.toolbar}>
				<div className={c.monthTitle}>
					{MONTHS[month]}
					<span className={c.monthYear}>{year}</span>
				</div>

				<div className={c.toolbarActions}>
					<button
						type="button"
						className={c.iconBtn}
						onClick={handlePrevMonth}
						aria-label="Предыдущий месяц"
					>
						<ChevronLeftIcon />
					</button>
					<button type="button" className={c.todayBtn} onClick={handleToday}>
						Сегодня
					</button>
					<button
						type="button"
						className={c.iconBtn}
						onClick={handleNextMonth}
						aria-label="Следующий месяц"
					>
						<ChevronRightIcon />
					</button>
				</div>
			</div>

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
								aria-label={`${formatFullDate(date)}${note ? ` — ${note}` : ""}`}
							>
								<span className={c.dayNumber}>{date.getDate()}</span>
								{note && <span className={c.dayNote}>{note}</span>}
							</button>
						);
					})}
				</div>
			</div>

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

				<Dialog.Body>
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
		</>
	);
}
