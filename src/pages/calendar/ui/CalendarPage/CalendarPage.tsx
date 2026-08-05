import { useMemo, useState } from "react";
import { Modal } from "@/shared/ui-kit/overlays";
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

/** Ключ дня в формате YYYY-MM-DD — по нему хранятся замечания. */
function toDayKey(date: Date): string {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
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

/** Заглушка вместо серверных данных — страница пока только шаблон. */
const MOCK_NOTES: Record<string, string> = (() => {
	const now = new Date();
	const day = (offset: number) =>
		toDayKey(
			new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset),
		);

	return {
		[day(0)]: "Созвон по релизу в 14:00",
		[day(2)]: "Проверить бэкапы",
		[day(-3)]: "Не забыть про отчёт за неделю",
	};
})();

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
	const [notes, setNotes] = useState<Record<string, string>>(MOCK_NOTES);

	const [editingDay, setEditingDay] = useState<Date | null>(null);
	const [draft, setDraft] = useState("");

	const year = viewDate.getFullYear();
	const month = viewDate.getMonth();

	const grid = useMemo(() => buildMonthGrid(year, month), [year, month]);

	/** Замечания текущего месяца — для списка под сеткой. */
	const monthNotes = useMemo(
		() =>
			grid
				.filter((date) => date.getMonth() === month && notes[toDayKey(date)])
				.map((date) => ({ date, text: notes[toDayKey(date)] })),
		[grid, month, notes],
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
		const key = toDayKey(editingDay);
		const text = draft.trim();

		setNotes((prev) => {
			if (!text) {
				const { [key]: _removed, ...rest } = prev;
				return rest;
			}
			return { ...prev, [key]: text };
		});

		handleCloseDay();
	};

	const handleDeleteNote = () => {
		if (!editingDay) return;
		const key = toDayKey(editingDay);

		setNotes((prev) => {
			const { [key]: _removed, ...rest } = prev;
			return rest;
		});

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

			{monthNotes.length === 0 ? (
				<div className={c.emptyState}>
					<span className={c.emptyIcon}>
						<NoteGlyph />
					</span>
					В этом месяце пока нет замечаний
				</div>
			) : (
				<div className={c.card}>
					{monthNotes.map(({ date, text }) => (
						<button
							key={toDayKey(date)}
							type="button"
							className={c.noteRow}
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

			<Modal
				open={editingDay !== null}
				title={editingDay ? formatFullDate(editingDay) : ""}
				size="sm"
				onClose={handleCloseDay}
				footer={
					<div className={c.modalFooter}>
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
						<button
							type="button"
							className={c.saveBtn}
							onClick={handleSaveNote}
						>
							Сохранить
						</button>
					</div>
				}
			>
				<textarea
					className={c.noteInput}
					placeholder="Замечание на этот день..."
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					rows={5}
					// biome-ignore lint/a11y/noAutofocus: поле — единственное действие в окне
					autoFocus
				/>
			</Modal>
		</>
	);
}
