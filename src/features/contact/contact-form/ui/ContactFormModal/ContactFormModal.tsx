import {
	Dialog,
	SwitchField,
	TextAreaField,
	TextField,
} from "@roman-cpp/nexus-ui-kit";
import { useId, useState } from "react";
import {
	BIRTHDAY_REMIND_OPTIONS,
	type Contact,
	type ContactChannel,
	type ContactFields,
	type ContactMessenger,
	parseBirthday,
} from "@/entities/contact";
import { browserTimeZone } from "@/entities/event";
import {
	ChannelListEditor,
	type Keyed,
	keyed,
	MessengerListEditor,
	TagsEditor,
	unkeyed,
} from "@/shared/ui-kit/channels";
import s from "./ContactFormModal.module.css";

const PHONE_LABELS = ["мобильный", "рабочий", "домашний"];
const EMAIL_LABELS = ["личная", "рабочая"];
const ADDRESS_LABELS = ["дом", "работа"];
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const MONTHS = [
	"января",
	"февраля",
	"марта",
	"апреля",
	"мая",
	"июня",
	"июля",
	"августа",
	"сентября",
	"октября",
	"ноября",
	"декабря",
];

interface Props {
	open: boolean;
	/** Правка — контакт; создание — undefined. */
	initial?: Contact;
	/** Компания нового контакта — «Добавить сотрудника» из карточки компании. */
	defaultCompany?: { id: string; name: string };
	/** Названия компаний справочника — подсказки поля «Компания». */
	companySuggestions?: string[];
	/** Уже существующие теги — подсказки при вводе. */
	tagSuggestions?: string[];
	isPending?: boolean;
	/** Ошибки полей от сервера: "first_name", "phones.1"… */
	serverErrors?: Record<string, string>;
	onSubmit: (fields: ContactFields) => void;
	onClose: () => void;
}

/** Форма контакта; монтируется на время показа — начинается с initial. */
export function ContactFormModal({ open, ...rest }: Props) {
	if (!open) return null;
	return <ContactForm {...rest} />;
}

interface Draft {
	firstName: string;
	lastName: string;
	/**
	 * Компания: companyId — связь из справочника, держится, пока название не
	 * тронули; исправили текст — уходит название, сервер найдет или заведет.
	 */
	companyId: string | null;
	company: string;
	position: string;
	phones: Keyed<ContactChannel>[];
	emails: Keyed<ContactChannel>[];
	messengers: Keyed<ContactMessenger>[];
	addresses: Keyed<ContactChannel>[];
	tags: string[];
	note: string;
	favorite: boolean;
	/** «Год неизвестен» — день и месяц без года. */
	noYear: boolean;
	birthDate: string; // YYYY-MM-DD, когда год известен
	birthDay: string; // 1–31, когда неизвестен
	birthMonth: string; // 1–12
	remind: string; // "" — не напоминать, иначе число дней
}

function toDraft(c?: Contact, defaultCompany?: Props["defaultCompany"]): Draft {
	const b = c?.birthday ? parseBirthday(c.birthday) : null;
	return {
		firstName: c?.firstName ?? "",
		lastName: c?.lastName ?? "",
		companyId: c?.companyId ?? defaultCompany?.id ?? null,
		company: c?.company ?? defaultCompany?.name ?? "",
		position: c?.position ?? "",
		// новая форма сразу с пустой строкой телефона и почты: так видно,
		// куда их вписывать
		phones: (c?.phones.length
			? c.phones
			: [{ label: "мобильный", value: "" }]
		).map(keyed),
		emails: (c?.emails.length
			? c.emails
			: [{ label: "личная", value: "" }]
		).map(keyed),
		messengers: (c?.messengers ?? []).map(keyed),
		addresses: (c?.addresses ?? []).map(keyed),
		tags: c?.tags ?? [],
		note: c?.note ?? "",
		favorite: c?.favorite ?? false,
		noYear: b !== null && b.year === null,
		birthDate: b?.year ? (c?.birthday ?? "") : "",
		birthDay: b && !b.year ? String(b.day) : "",
		birthMonth: b && !b.year ? String(b.month) : "",
		remind: c?.birthdayRemindDays == null ? "" : String(c.birthdayRemindDays),
	};
}

function birthdayOf(d: Draft): string | null {
	if (!d.noYear) return d.birthDate || null;
	if (!d.birthDay || !d.birthMonth) return null;
	return `--${d.birthMonth.padStart(2, "0")}-${d.birthDay.padStart(2, "0")}`;
}

function ContactForm({
	initial,
	defaultCompany,
	companySuggestions = [],
	tagSuggestions = [],
	isPending = false,
	serverErrors = {},
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const companyListId = useId();
	const [d, setD] = useState(() => toDraft(initial, defaultCompany));
	const [clientError, setClientError] = useState<string | null>(null);
	// поля, тронутые после ответа сервера: его ошибка про них уже неактуальна
	const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());

	const err = (path: string) =>
		touched.has(path) ? undefined : serverErrors[path];
	const patch = (next: Partial<Draft>, path?: string) => {
		setD((cur) => ({ ...cur, ...next }));
		if (path)
			setTouched((prev) => (prev.has(path) ? prev : new Set(prev).add(path)));
		setClientError(null);
	};

	const birthday = birthdayOf(d);

	function submit() {
		if (isPending) return;
		if (!d.firstName.trim() && !d.lastName.trim() && !d.company.trim()) {
			setClientError("Укажите имя, фамилию или компанию");
			return;
		}
		setTouched(new Set());
		onSubmit({
			firstName: d.firstName,
			lastName: d.lastName,
			companyId: d.companyId,
			company: d.company.trim(),
			position: d.position,
			// пустые строки уберёт и сервер, но не будем их и слать
			phones: d.phones.filter((p) => p.value.trim()).map(unkeyed),
			emails: d.emails.filter((e) => e.value.trim()).map(unkeyed),
			messengers: d.messengers.filter((m) => m.value.trim()).map(unkeyed),
			addresses: d.addresses.filter((a) => a.value.trim()).map(unkeyed),
			tags: d.tags,
			note: d.note,
			favorite: d.favorite,
			birthday,
			birthdayRemindDays: birthday && d.remind !== "" ? Number(d.remind) : null,
			// пояс сохраненного контакта при правке не меняется — как у
			// мероприятий: правка в поездке не должна сдвигать напоминание
			timeZone: initial?.timeZone ?? browserTimeZone(),
		});
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={560}>
			<Dialog.Header>
				<Dialog.Title>
					{initial ? "Изменить контакт" : "Новый контакт"}
				</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<div className={s.row}>
					<Field error={err("first_name") ?? clientError ?? undefined}>
						<TextField
							label="Имя"
							value={d.firstName}
							onChange={(e) =>
								patch({ firstName: e.target.value }, "first_name")
							}
							autoFocus={!initial}
						/>
					</Field>
					<Field error={err("last_name")}>
						<TextField
							label="Фамилия"
							value={d.lastName}
							onChange={(e) =>
								patch({ lastName: e.target.value }, "first_name")
							}
						/>
					</Field>
				</div>
				<div className={s.row}>
					<Field error={err("company") ?? err("company_id")}>
						<TextField
							label="Компания"
							value={d.company}
							list={companyListId}
							placeholder="Выберите или впишите новую"
							onChange={(e) =>
								patch(
									{ company: e.target.value, companyId: null },
									"company_id",
								)
							}
						/>
						<datalist id={companyListId}>
							{companySuggestions.map((name) => (
								<option key={name} value={name} />
							))}
						</datalist>
					</Field>
					<Field error={err("position")}>
						<TextField
							label="Должность"
							value={d.position}
							onChange={(e) => patch({ position: e.target.value }, "position")}
						/>
					</Field>
				</div>

				<ChannelListEditor
					title="Телефоны"
					path="phones"
					items={d.phones}
					labels={PHONE_LABELS}
					inputType="tel"
					placeholder="+7 999 123-45-67"
					addLabel="+ телефон"
					errors={err}
					onChange={(phones, path) => patch({ phones }, path)}
				/>
				<ChannelListEditor
					title="Почта"
					path="emails"
					items={d.emails}
					labels={EMAIL_LABELS}
					inputType="email"
					placeholder="name@example.com"
					addLabel="+ почта"
					errors={err}
					onChange={(emails, path) => patch({ emails }, path)}
				/>
				<MessengerListEditor
					items={d.messengers}
					errors={err}
					onChange={(messengers, path) => patch({ messengers }, path)}
				/>
				<ChannelListEditor
					title="Адреса"
					path="addresses"
					items={d.addresses}
					labels={ADDRESS_LABELS}
					inputType="text"
					placeholder="Город, улица, дом"
					addLabel="+ адрес"
					errors={err}
					onChange={(addresses, path) => patch({ addresses }, path)}
				/>

				<fieldset className={s.group}>
					<legend className={s.groupTitle}>День рождения</legend>
					<div className={s.row}>
						{d.noYear ? (
							<div className={s.pair}>
								<select
									className={s.input}
									aria-label="День"
									value={d.birthDay}
									onChange={(e) =>
										patch({ birthDay: e.target.value }, "birthday")
									}
								>
									<option value="">День</option>
									{DAYS.map((day) => (
										<option key={day} value={day}>
											{day}
										</option>
									))}
								</select>
								<select
									className={s.input}
									aria-label="Месяц"
									value={d.birthMonth}
									onChange={(e) =>
										patch({ birthMonth: e.target.value }, "birthday")
									}
								>
									<option value="">Месяц</option>
									{MONTHS.map((m, i) => (
										<option key={m} value={i + 1}>
											{m}
										</option>
									))}
								</select>
							</div>
						) : (
							<input
								type="date"
								className={s.input}
								aria-label="Дата рождения"
								value={d.birthDate}
								max={new Date().toISOString().slice(0, 10)}
								onChange={(e) =>
									patch({ birthDate: e.target.value }, "birthday")
								}
							/>
						)}
						<select
							className={s.input}
							aria-label="Напоминание о дне рождения"
							value={d.remind}
							disabled={!birthday}
							onChange={(e) =>
								patch({ remind: e.target.value }, "birthday_remind_days")
							}
						>
							{BIRTHDAY_REMIND_OPTIONS.map((o) => (
								<option key={o.label} value={o.value ?? ""}>
									{o.label}
								</option>
							))}
						</select>
					</div>
					<SwitchField
						label="Год неизвестен"
						checked={d.noYear}
						onChange={(e) => patch({ noYear: e.target.checked }, "birthday")}
					/>
					{(err("birthday") || err("birthday_remind_days")) && (
						<p className={s.error}>
							{err("birthday") ?? err("birthday_remind_days")}
						</p>
					)}
				</fieldset>

				<TagsEditor
					tags={d.tags}
					suggestions={tagSuggestions}
					placeholder="Работа, Семья…"
					error={err("tags")}
					onChange={(tags) => patch({ tags }, "tags")}
				/>

				<Field error={err("note")}>
					<TextAreaField
						label="Заметка"
						rows={3}
						value={d.note}
						placeholder="Как познакомились, о чём договорились…"
						onChange={(e) => patch({ note: e.target.value }, "note")}
					/>
				</Field>

				<SwitchField
					label="В избранном"
					checked={d.favorite}
					onChange={(e) => patch({ favorite: e.target.checked })}
				/>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={isPending}>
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
