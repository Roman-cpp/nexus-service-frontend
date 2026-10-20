import { useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "@/core/toast";
import {
	type Employee,
	INTERACTION_KINDS,
	INTERACTION_LABELS,
	type Interaction,
	type InteractionFields,
	type InteractionKind,
	useCompanyMutations,
	useInteractions,
} from "@/entities/company";
import { todayKey } from "@/entities/event";
import { fieldViolations } from "@/shared/lib";
import s from "./InteractionLog.module.css";

const dateLabel = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	year: "numeric",
});
const formatDay = (key: string) => {
	const [y, m, d] = key.split("-").map(Number);
	return dateLabel.format(new Date(y, m - 1, d));
};

interface Props {
	companyId: string;
	/** Сотрудники — варианты «с кем». */
	employees: Employee[];
}

/**
 * Журнал взаимодействий: «12 октября — звонок, обсудили цены». Добавление —
 * прямо в карточке, без отдельного окна; правка — на месте записи.
 */
export function InteractionLog({ companyId, employees }: Props) {
	const list = useInteractions(companyId);
	const { addInteraction, replaceInteraction, deleteInteraction } =
		useCompanyMutations();
	const [editingId, setEditingId] = useState<string | null>(null);

	const items = useMemo(
		() => list.data?.pages.flatMap((p) => p.data) ?? [],
		[list.data],
	);

	return (
		<section className={s.card}>
			<h2 className={s.title}>Журнал</h2>

			<InteractionEditor
				key="new"
				employees={employees}
				submitLabel="Добавить"
				isPending={addInteraction.isPending}
				onSubmit={(fields, done) =>
					addInteraction.mutate(
						{ companyId, fields },
						{ onSuccess: () => done(), onError: done },
					)
				}
			/>

			{list.isPending && <p className={s.muted}>Загрузка…</p>}
			{list.isSuccess && items.length === 0 && (
				<p className={s.muted}>
					Записей пока нет: здесь удобно отмечать звонки, встречи и
					договорённости.
				</p>
			)}

			<ul className={s.list}>
				{items.map((i) =>
					editingId === i.id ? (
						<li key={i.id} className={s.item}>
							<InteractionEditor
								initial={i}
								employees={employees}
								submitLabel="Сохранить"
								isPending={replaceInteraction.isPending}
								onCancel={() => setEditingId(null)}
								onSubmit={(fields, done) =>
									replaceInteraction.mutate(
										{ companyId, id: i.id, fields },
										{
											onSuccess: () => {
												done();
												setEditingId(null);
											},
											onError: done,
										},
									)
								}
							/>
						</li>
					) : (
						<InteractionRow
							key={i.id}
							item={i}
							onEdit={() => setEditingId(i.id)}
							onDelete={() =>
								deleteInteraction.mutate(
									{ companyId, id: i.id },
									{
										onError: () =>
											toast({ title: "Не удалось удалить", variant: "error" }),
									},
								)
							}
						/>
					),
				)}
			</ul>

			{list.hasNextPage && (
				<button
					type="button"
					className={s.more}
					onClick={() => list.fetchNextPage()}
					disabled={list.isFetchingNextPage}
				>
					Показать раньше
				</button>
			)}
		</section>
	);
}

function InteractionRow({
	item,
	onEdit,
	onDelete,
}: {
	item: Interaction;
	onEdit: () => void;
	onDelete: () => void;
}) {
	return (
		<li className={s.item}>
			<div className={s.meta}>
				<span className={`${s.kind} ${s[`kind_${item.kind}`]}`}>
					{INTERACTION_LABELS[item.kind]}
				</span>
				<span>{formatDay(item.happenedOn)}</span>
				{item.contactId && item.contactName && (
					// «с Аня Петрова» не склонить — поэтому имя без предлога
					<Link
						to={`/contacts/${item.contactId}`}
						className={s.with}
						title="С кем"
					>
						· {item.contactName}
					</Link>
				)}
				<span className={s.actions}>
					<button type="button" className={s.linkBtn} onClick={onEdit}>
						Изменить
					</button>
					<button
						type="button"
						className={`${s.linkBtn} ${s.danger}`}
						onClick={onDelete}
					>
						Удалить
					</button>
				</span>
			</div>
			<p className={s.text}>{item.text}</p>
		</li>
	);
}

function InteractionEditor({
	initial,
	employees,
	submitLabel,
	isPending,
	onSubmit,
	onCancel,
}: {
	initial?: Interaction;
	employees: Employee[];
	submitLabel: string;
	isPending: boolean;
	/** done(err) — запрос закончился; без ошибки черновик новой записи чистится. */
	onSubmit: (fields: InteractionFields, done: (err?: unknown) => void) => void;
	onCancel?: () => void;
}) {
	const [kind, setKind] = useState<InteractionKind>(initial?.kind ?? "call");
	const [day, setDay] = useState(initial?.happenedOn ?? todayKey());
	const [contactId, setContactId] = useState(initial?.contactId ?? "");
	const [text, setText] = useState(initial?.text ?? "");
	const [errors, setErrors] = useState<Record<string, string>>({});

	function submit() {
		if (!text.trim()) {
			setErrors({ text: "Опишите, что было" });
			return;
		}
		onSubmit(
			{ kind, happenedOn: day, text, contactId: contactId || null },
			(err) => {
				if (err) {
					const fields = fieldViolations(err);
					setErrors(fields);
					if (Object.keys(fields).length === 0)
						toast({ title: "Не удалось сохранить", variant: "error" });
					return;
				}
				setErrors({});
				if (!initial) setText("");
			},
		);
	}

	return (
		<div className={s.editor}>
			<div className={s.editorRow}>
				<select
					className={s.input}
					aria-label="Что было"
					value={kind}
					onChange={(e) => setKind(e.target.value as InteractionKind)}
				>
					{INTERACTION_KINDS.map((k) => (
						<option key={k} value={k}>
							{INTERACTION_LABELS[k]}
						</option>
					))}
				</select>
				<input
					type="date"
					className={s.input}
					aria-label="Когда"
					value={day}
					onChange={(e) => setDay(e.target.value)}
				/>
				{employees.length > 0 && (
					<select
						className={s.input}
						aria-label="С кем"
						value={contactId}
						onChange={(e) => setContactId(e.target.value)}
					>
						<option value="">С кем — не важно</option>
						{employees.map((e) => (
							<option key={e.id} value={e.id}>
								{`${e.firstName} ${e.lastName}`.trim()}
							</option>
						))}
					</select>
				)}
			</div>
			<textarea
				className={s.textarea}
				aria-label="Что обсудили"
				placeholder="Что обсудили, о чём договорились…"
				rows={2}
				value={text}
				onChange={(e) => {
					setText(e.target.value);
					setErrors({});
				}}
				onKeyDown={(e) => {
					// Ctrl/Cmd+Enter — сохранить, не убирая руки с клавиатуры
					if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit();
				}}
			/>
			{(errors.text ||
				errors.happened_on ||
				errors.kind ||
				errors.contact_id) && (
				<p className={s.error}>
					{errors.text ??
						errors.happened_on ??
						errors.kind ??
						errors.contact_id}
				</p>
			)}
			<div className={s.editorActions}>
				{onCancel && (
					<button
						type="button"
						className={s.btn}
						onClick={onCancel}
						disabled={isPending}
					>
						Отмена
					</button>
				)}
				<button
					type="button"
					className={`${s.btn} ${s.btnAccent}`}
					onClick={submit}
					disabled={isPending}
				>
					{submitLabel}
				</button>
			</div>
		</div>
	);
}
