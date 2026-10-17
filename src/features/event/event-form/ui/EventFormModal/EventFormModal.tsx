import {
	Dialog,
	SelectField,
	type SelectOption,
	SwitchField,
	TextField,
} from "@roman-cpp/nexus-ui-kit";
import { type FormEvent, useState } from "react";
import {
	browserTimeZone,
	EVENT_STATUS_LABELS,
	EVENT_STATUSES,
	type EventFieldsDTO,
	type EventItem,
	type EventStatus,
	todayKey,
} from "@/entities/event";
import s from "./EventFormModal.module.css";

const STATUS_OPTIONS: SelectOption<EventStatus>[] = EVENT_STATUSES.map(
	(status) => ({ value: status, label: EVENT_STATUS_LABELS[status] }),
);

interface Props {
	open: boolean;
	/** Правка — мероприятие; создание — undefined. */
	initial?: EventItem;
	/** День, на который создаётся мероприятие (из календаря). */
	defaultDate?: string;
	isPending?: boolean;
	/** Ошибки полей от сервера, ключи — snake_case, как в API. */
	serverErrors?: Record<string, string>;
	onSubmit: (dto: EventFieldsDTO) => void;
	onClose: () => void;
}

/**
 * Форма мероприятия. Монтируется только на время показа — каждый раз
 * начинается с initial, без сбрасывающего эффекта.
 */
export function EventFormModal({ open, ...rest }: Props) {
	if (!open) return null;
	return <EventForm {...rest} />;
}

interface Draft {
	title: string;
	startsOn: string;
	endsOn: string;
	allDay: boolean;
	startTime: string;
	endTime: string;
	place: string;
	placeUrl: string;
	status: EventStatus;
}

function initialDraft(initial?: EventItem, defaultDate?: string): Draft {
	if (initial) {
		return {
			title: initial.title,
			startsOn: initial.startsOn,
			endsOn: initial.endsOn,
			allDay: initial.startTime === null,
			startTime: initial.startTime ?? "",
			endTime: initial.endTime ?? "",
			place: initial.place,
			placeUrl: initial.placeUrl,
			status: initial.status,
		};
	}
	const day = defaultDate ?? todayKey();
	return {
		title: "",
		startsOn: day,
		endsOn: day,
		allDay: false,
		startTime: "",
		endTime: "",
		place: "",
		placeUrl: "",
		status: "planned",
	};
}

/** Какие поля API (snake_case) затрагивает поле формы. */
const FIELD_PATHS: Record<keyof Draft, string[]> = {
	title: ["title"],
	startsOn: ["starts_on", "ends_on"],
	endsOn: ["ends_on"],
	// «весь день» убирает время целиком
	allDay: ["start_time", "end_time"],
	startTime: ["start_time", "end_time"],
	endTime: ["end_time"],
	place: ["place"],
	placeUrl: ["place_url"],
	status: ["status"],
};

/**
 * Проверки, которые не стоит гонять через сервер: незаполненное и
 * перепутанные концы. Остальное (формат ссылки, длина) — по ответу сервера.
 */
function validate(d: Draft): Record<string, string> {
	const errors: Record<string, string> = {};
	if (!d.title.trim()) errors.title = "Название обязательно";
	if (!d.startsOn) errors.starts_on = "Укажите дату";
	if (d.endsOn && d.endsOn < d.startsOn) errors.ends_on = "Конец раньше начала";
	if (!d.allDay) {
		if (!d.startTime)
			errors.start_time = "Укажите время или включите «Весь день»";
		if (
			d.startTime &&
			d.endTime &&
			(d.endsOn || d.startsOn) === d.startsOn &&
			d.endTime <= d.startTime
		) {
			errors.end_time = "Окончание позже начала";
		}
	}
	return errors;
}

function EventForm({
	initial,
	defaultDate,
	isPending = false,
	serverErrors = {},
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [draft, setDraft] = useState(() => initialDraft(initial, defaultDate));
	const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
	// Поля, исправленные после ответа сервера: его ошибка про них уже не
	// актуальна. Новые serverErrors приходят после новой отправки — тогда
	// список сбрасывается в submit.
	const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());

	const visibleServerErrors = Object.fromEntries(
		Object.entries(serverErrors).filter(([field]) => !touched.has(field)),
	);
	// своя ошибка поля важнее серверной: она про то, что видно сейчас
	const errors = { ...visibleServerErrors, ...clientErrors };

	const patch = (next: Partial<Draft>) => {
		setTouched((prev) => {
			const out = new Set(prev);
			for (const key of Object.keys(next)) {
				for (const field of FIELD_PATHS[key as keyof Draft]) out.add(field);
			}
			return out;
		});
		setDraft((d) => {
			const merged = { ...d, ...next };
			// сдвинули начало за конец — конец едет следом: так однодневное
			// мероприятие остаётся однодневным при смене даты
			if (next.startsOn && merged.endsOn < next.startsOn) {
				merged.endsOn = next.startsOn;
			}
			return merged;
		});
		setClientErrors({});
	};

	function submit(e?: FormEvent) {
		e?.preventDefault();
		if (isPending) return;

		const found = validate(draft);
		setClientErrors(found);
		setTouched(new Set());
		if (Object.keys(found).length > 0) return;

		onSubmit({
			title: draft.title.trim(),
			startsOn: draft.startsOn,
			endsOn: draft.endsOn || draft.startsOn,
			startTime: draft.allDay ? null : draft.startTime,
			endTime: draft.allDay || !draft.endTime ? null : draft.endTime,
			// пояс, в котором мероприятие заведено, при правке не меняется:
			// иначе правка названия в поездке сдвинула бы напоминания
			timeZone: initial?.timeZone ?? browserTimeZone(),
			place: draft.place.trim(),
			placeUrl: draft.placeUrl.trim(),
			status: draft.status,
		});
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={520}>
			<Dialog.Header>
				<Dialog.Title>
					{initial ? "Изменить мероприятие" : "Новое мероприятие"}
				</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<form className={s.form} onSubmit={submit} noValidate>
					<Field error={errors.title}>
						<TextField
							label="Название"
							placeholder="Концерт, конференция, встреча…"
							value={draft.title}
							onChange={(e) => patch({ title: e.target.value })}
							autoFocus={!initial}
						/>
					</Field>

					<div className={s.row}>
						<Field error={errors.starts_on}>
							<TextField
								label="Начало"
								type="date"
								value={draft.startsOn}
								onChange={(e) => patch({ startsOn: e.target.value })}
							/>
						</Field>
						{!draft.allDay && (
							<Field error={errors.start_time}>
								<TextField
									label="Время"
									type="time"
									value={draft.startTime}
									onChange={(e) => patch({ startTime: e.target.value })}
								/>
							</Field>
						)}
					</div>

					<div className={s.row}>
						<Field error={errors.ends_on}>
							<TextField
								label="Окончание"
								type="date"
								value={draft.endsOn}
								min={draft.startsOn}
								onChange={(e) => patch({ endsOn: e.target.value })}
							/>
						</Field>
						{!draft.allDay && (
							<Field error={errors.end_time}>
								<TextField
									label="Время"
									type="time"
									value={draft.endTime}
									onChange={(e) => patch({ endTime: e.target.value })}
								/>
							</Field>
						)}
					</div>

					<SwitchField
						label="Весь день"
						checked={draft.allDay}
						onChange={(e) => patch({ allDay: e.target.checked })}
					/>

					<Field error={errors.place}>
						<TextField
							label="Место"
							placeholder="Адрес или название площадки"
							value={draft.place}
							onChange={(e) => patch({ place: e.target.value })}
						/>
					</Field>

					<Field error={errors.place_url}>
						<TextField
							label="Ссылка на карту или трансляцию"
							type="url"
							inputMode="url"
							placeholder="https://…"
							value={draft.placeUrl}
							onChange={(e) => patch({ placeUrl: e.target.value })}
						/>
					</Field>

					<Field error={errors.status}>
						<SelectField
							label="Статус"
							options={STATUS_OPTIONS}
							value={draft.status}
							onChange={(e) => patch({ status: e.target.value as EventStatus })}
						/>
					</Field>

					{errors.time_zone && <p className={s.error}>{errors.time_zone}</p>}

					{/* Enter в любом поле отправляет форму */}
					<button type="submit" hidden />
				</form>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={() => submit()} disabled={isPending}>
					{initial ? "Сохранить" : "Создать"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}

function Field({
	error,
	children,
}: {
	error?: string;
	children: React.ReactNode;
}) {
	return (
		<div className={s.field}>
			{children}
			{error && (
				<p className={s.error} role="alert">
					{error}
				</p>
			)}
		</div>
	);
}
