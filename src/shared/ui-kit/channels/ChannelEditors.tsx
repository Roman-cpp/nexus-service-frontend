import { type KeyboardEvent, useId, useState } from "react";
import { MESSENGER_LABELS, MESSENGER_TYPES } from "../../lib/channelLinks";
import type { Channel, Messenger, MessengerType } from "../../model";
import s from "./Channels.module.css";

/*
 * Редакторы каналов связи для форм контакта и компании: повторяемые строки
 * «метка — значение», мессенджеры и теги. Ошибки сервера приходят путями
 * "phones.1" — редактор показывает их под своей строкой.
 */

/**
 * Строка черновика с устойчивым ключом: с ключом-индексом удаление строки
 * из середины переносило бы фокус и ввод на соседнюю.
 */
export type Keyed<T> = T & { key: number };

let nextKey = 0;
export const keyed = <T,>(item: T): Keyed<T> => ({ ...item, key: nextKey++ });
export const unkeyed = <T,>({ key: _key, ...item }: Keyed<T>): T =>
	item as unknown as T;

/** Ошибка поля по пути; undefined — ошибки нет. */
export type FieldErrors = (path: string) => string | undefined;

interface ChannelListProps {
	title: string;
	/** Путь в ошибках сервера: phones, emails, addresses. */
	path: string;
	items: Keyed<Channel>[];
	/** Подсказки меток («мобильный», «рабочий»…). */
	labels: string[];
	inputType: "tel" | "email" | "text";
	placeholder: string;
	addLabel: string;
	errors: FieldErrors;
	onChange: (items: Keyed<Channel>[], touchedPath: string) => void;
}

export function ChannelListEditor({
	title,
	path,
	items,
	labels,
	inputType,
	placeholder,
	addLabel,
	errors,
	onChange,
}: ChannelListProps) {
	const listId = useId();
	const update = (i: number, next: Partial<Channel>) => {
		const copy = [...items];
		copy[i] = { ...copy[i], ...next };
		onChange(copy, `${path}.${i}`);
	};

	return (
		<fieldset className={s.group}>
			<legend className={s.groupTitle}>{title}</legend>
			{items.map((item, i) => (
				<div key={item.key} className={s.channel}>
					<div className={s.channelRow}>
						<input
							className={s.labelInput}
							aria-label="Метка"
							list={listId}
							value={item.label}
							onChange={(e) => update(i, { label: e.target.value })}
						/>
						<input
							className={s.valueInput}
							type={inputType}
							inputMode={
								inputType === "tel"
									? "tel"
									: inputType === "email"
										? "email"
										: undefined
							}
							aria-label={title}
							placeholder={placeholder}
							value={item.value}
							onChange={(e) => update(i, { value: e.target.value })}
						/>
						<RemoveButton
							onClick={() =>
								onChange(
									items.filter((_, j) => j !== i),
									path,
								)
							}
						/>
					</div>
					{errors(`${path}.${i}`) && (
						<p className={s.error}>{errors(`${path}.${i}`)}</p>
					)}
				</div>
			))}
			<datalist id={listId}>
				{labels.map((l) => (
					<option key={l} value={l} />
				))}
			</datalist>
			{errors(path) && <p className={s.error}>{errors(path)}</p>}
			<button
				type="button"
				className={s.addBtn}
				onClick={() =>
					onChange(
						[...items, keyed({ label: labels[0] ?? "", value: "" })],
						path,
					)
				}
			>
				{addLabel}
			</button>
		</fieldset>
	);
}

interface MessengerListProps {
	items: Keyed<Messenger>[];
	errors: FieldErrors;
	onChange: (items: Keyed<Messenger>[], touchedPath: string) => void;
}

export function MessengerListEditor({
	items,
	errors,
	onChange,
}: MessengerListProps) {
	const update = (i: number, next: Partial<Messenger>) => {
		const copy = [...items];
		copy[i] = { ...copy[i], ...next };
		onChange(copy, `messengers.${i}`);
	};

	return (
		<fieldset className={s.group}>
			<legend className={s.groupTitle}>Мессенджеры и соцсети</legend>
			{items.map((m, i) => (
				<div key={m.key} className={s.channel}>
					<div className={s.channelRow}>
						<select
							className={s.labelInput}
							aria-label="Мессенджер"
							value={m.type}
							onChange={(e) =>
								update(i, { type: e.target.value as MessengerType })
							}
						>
							{MESSENGER_TYPES.map((t) => (
								<option key={t} value={t}>
									{MESSENGER_LABELS[t]}
								</option>
							))}
						</select>
						<input
							className={s.valueInput}
							aria-label="Ник, номер или ссылка"
							placeholder="@ник, номер или ссылка"
							value={m.value}
							onChange={(e) => update(i, { value: e.target.value })}
						/>
						<RemoveButton
							onClick={() =>
								onChange(
									items.filter((_, j) => j !== i),
									"messengers",
								)
							}
						/>
					</div>
					{errors(`messengers.${i}`) && (
						<p className={s.error}>{errors(`messengers.${i}`)}</p>
					)}
				</div>
			))}
			<button
				type="button"
				className={s.addBtn}
				onClick={() =>
					onChange(
						[...items, keyed<Messenger>({ type: "telegram", value: "" })],
						"messengers",
					)
				}
			>
				+ мессенджер
			</button>
		</fieldset>
	);
}

interface TagsEditorProps {
	tags: string[];
	/** Уже существующие теги — подсказки. */
	suggestions?: string[];
	error?: string;
	placeholder?: string;
	onChange: (tags: string[]) => void;
}

/**
 * Теги чипами: Enter или запятая добавляет, Backspace в пустом поле убирает
 * последний. Недописанный тег добавляется, когда поле теряет фокус — в том
 * числе при нажатии «Сохранить».
 */
export function TagsEditor({
	tags,
	suggestions = [],
	error,
	placeholder,
	onChange,
}: TagsEditorProps) {
	const listId = useId();
	const [input, setInput] = useState("");
	const has = (t: string) =>
		tags.some((x) => x.toLowerCase() === t.toLowerCase());

	function add(raw: string) {
		const tag = raw.trim().replace(/\s+/g, " ");
		if (tag && !has(tag)) onChange([...tags, tag]);
		setInput("");
	}

	function onKey(e: KeyboardEvent<HTMLInputElement>) {
		if (e.key === "Enter" || e.key === ",") {
			e.preventDefault();
			add(input);
		} else if (e.key === "Backspace" && !input && tags.length) {
			onChange(tags.slice(0, -1));
		}
	}

	return (
		<fieldset className={s.group}>
			<legend className={s.groupTitle}>Теги</legend>
			<div className={s.tags}>
				{tags.map((t) => (
					<span key={t} className={s.tag}>
						{t}
						<button
							type="button"
							className={s.tagRemove}
							aria-label={`Убрать тег ${t}`}
							onClick={() => onChange(tags.filter((x) => x !== t))}
						>
							×
						</button>
					</span>
				))}
				<input
					className={s.tagInput}
					aria-label="Новый тег"
					placeholder={tags.length ? "" : placeholder}
					value={input}
					list={listId}
					onChange={(e) => setInput(e.target.value)}
					onKeyDown={onKey}
					onBlur={() => input.trim() && add(input)}
				/>
				<datalist id={listId}>
					{suggestions
						.filter((t) => !has(t))
						.map((t) => (
							<option key={t} value={t} />
						))}
				</datalist>
			</div>
			{error && <p className={s.error}>{error}</p>}
		</fieldset>
	);
}

function RemoveButton({ onClick }: { onClick: () => void }) {
	return (
		<button
			type="button"
			className={s.remove}
			onClick={onClick}
			aria-label="Убрать строку"
		>
			<svg viewBox="0 0 16 16" aria-hidden="true">
				<path d="M4 4l8 8M12 4l-8 8" />
			</svg>
		</button>
	);
}
