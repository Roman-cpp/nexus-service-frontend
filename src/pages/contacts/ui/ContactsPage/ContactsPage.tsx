import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { companyKeys, useCompanyNames } from "@/entities/company";
import {
	type Contact,
	ContactAvatar,
	type ContactFields,
	contactLetter,
	contactName,
	useContactList,
	useContactMutations,
	useContactTags,
} from "@/entities/contact";
import { ContactFormModal } from "@/features/contact/contact-form";
import { fieldViolations, telHref, useDebouncedCallback } from "@/shared/lib";
import s from "./ContactsPage.module.css";

/** Пауза в наборе поиска перед запросом. */
const SEARCH_DELAY = 250;

export function ContactsPage() {
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const tag = searchParams.get("tag") ?? "";
	const favorite = searchParams.get("favorite") === "1";

	const [query, setQuery] = useState("");
	const [debouncedQuery, setDebouncedQuery] = useState("");
	const search = useDebouncedCallback(
		(q: string) => setDebouncedQuery(q.trim()),
		SEARCH_DELAY,
	);

	const list = useContactList({ q: debouncedQuery, tag, favorite });
	const tags = useContactTags();
	const { createContact } = useContactMutations();
	const companyNames = useCompanyNames();
	const queryClient = useQueryClient();

	const [formOpen, setFormOpen] = useState(false);
	const [formErrors, setFormErrors] = useState<Record<string, string>>({});

	const contacts = useMemo(
		() => list.data?.pages.flatMap((p) => p.data) ?? [],
		[list.data],
	);

	/** Алфавитные группы: сервер уже отдал по алфавиту. */
	const groups = useMemo(() => {
		const out: { letter: string; items: Contact[] }[] = [];
		for (const c of contacts) {
			const letter = contactLetter(c);
			if (out.at(-1)?.letter !== letter) out.push({ letter, items: [] });
			out.at(-1)?.items.push(c);
		}
		return out;
	}, [contacts]);

	const setFilter = (next: { tag?: string; favorite?: boolean }) => {
		const params: Record<string, string> = {};
		if (next.tag) params.tag = next.tag;
		if (next.favorite) params.favorite = "1";
		setSearchParams(params);
	};

	function handleCreate(fields: ContactFields) {
		setFormErrors({});
		createContact.mutate(fields, {
			onSuccess: (c) => {
				// вписанная текстом компания могла только что появиться
				queryClient.invalidateQueries({ queryKey: companyKeys.all });
				setFormOpen(false);
				navigate(`/contacts/${c.id}`);
			},
			onError: (err) => setFormErrors(fieldViolations(err)),
		});
	}

	const filtered = Boolean(debouncedQuery || tag || favorite);

	return (
		<>
			<div className={s.header}>
				<label className={s.search}>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<circle cx="7" cy="7" r="4.5" />
						<path d="M10.5 10.5L14 14" />
					</svg>
					<input
						type="search"
						placeholder="Имя, компания, номер, почта, тег…"
						aria-label="Поиск контактов"
						value={query}
						onChange={(e) => {
							setQuery(e.target.value);
							search.call(e.target.value);
						}}
					/>
				</label>
				<button
					type="button"
					className={s.newBtn}
					onClick={() => {
						setFormErrors({});
						setFormOpen(true);
					}}
				>
					+ Новый контакт
				</button>
			</div>

			<div className={s.chips}>
				<button
					type="button"
					className={`${s.chip} ${!tag && !favorite ? s.chipActive : ""}`}
					onClick={() => setFilter({})}
				>
					Все
				</button>
				<button
					type="button"
					className={`${s.chip} ${favorite ? s.chipActive : ""}`}
					onClick={() => setFilter({ favorite: !favorite })}
				>
					★ Избранные
				</button>
				{tags.data?.map((t) => (
					<button
						key={t.name}
						type="button"
						className={`${s.chip} ${tag === t.name ? s.chipActive : ""}`}
						onClick={() => setFilter({ tag: tag === t.name ? "" : t.name })}
					>
						{t.name}
						<span className={s.chipCount}>{t.count}</span>
					</button>
				))}
			</div>

			{list.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{list.isError && (
				<div className={s.emptyState}>Не удалось загрузить контакты</div>
			)}
			{list.isSuccess && contacts.length === 0 && (
				<div className={s.emptyState}>
					{filtered
						? "Ничего не нашлось"
						: "Контактов пока нет. Добавьте первый — с телефонами, почтой и днём рождения."}
				</div>
			)}

			{groups.map((g) => (
				<section key={g.letter} className={s.group}>
					<div className={s.letter}>{g.letter}</div>
					<ul className={s.card}>
						{g.items.map((c) => (
							<ContactRow key={c.id} contact={c} />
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

			<ContactFormModal
				open={formOpen}
				tagSuggestions={tags.data?.map((t) => t.name)}
				companySuggestions={companyNames.data}
				isPending={createContact.isPending}
				serverErrors={formErrors}
				onSubmit={handleCreate}
				onClose={() => setFormOpen(false)}
			/>
		</>
	);
}

function ContactRow({ contact }: { contact: Contact }) {
	const name = contactName(contact);
	const sub =
		[contact.company !== name ? contact.company : "", contact.position]
			.filter(Boolean)
			.join(" · ") ||
		contact.phones[0]?.value ||
		contact.emails[0]?.value ||
		"";
	const phone = contact.phones[0];

	return (
		<li className={s.row}>
			<Link to={`/contacts/${contact.id}`} className={s.rowLink}>
				<ContactAvatar contact={contact} size={38} />
				<span className={s.info}>
					<span className={s.name}>
						{name}
						{contact.favorite && (
							<span className={s.star} role="img" aria-label="в избранном">
								★
							</span>
						)}
					</span>
					{sub && <span className={s.sub}>{sub}</span>}
				</span>
			</Link>
			{phone && (
				<a
					className={s.callBtn}
					href={telHref(phone.value)}
					title={`Позвонить: ${phone.value}`}
				>
					<span className={s.srOnly}>Позвонить: {phone.value}</span>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M5.5 2.5l1.5 3-1.5 1a7 7 0 003.5 3.5l1-1.5 3 1.5v2a1.5 1.5 0 01-1.5 1.5A10.5 10.5 0 012 4a1.5 1.5 0 011.5-1.5z" />
					</svg>
				</a>
			)}
		</li>
	);
}
