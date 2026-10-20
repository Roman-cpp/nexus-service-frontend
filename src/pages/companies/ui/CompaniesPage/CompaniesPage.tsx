import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
	type Company,
	type CompanyFields,
	CompanyLogo,
	type CompanyRelation,
	RELATION_LABELS,
	RELATIONS,
	useCompanyList,
	useCompanyMutations,
	useCompanyTags,
} from "@/entities/company";
import { CompanyFormModal } from "@/features/company/company-form";
import { fieldViolations, useDebouncedCallback } from "@/shared/lib";
import s from "./CompaniesPage.module.css";

export function CompaniesPage() {
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const tag = searchParams.get("tag") ?? "";
	const relation = (searchParams.get("relation") ?? "") as CompanyRelation;

	const [query, setQuery] = useState("");
	const [debounced, setDebounced] = useState("");
	const search = useDebouncedCallback(
		(q: string) => setDebounced(q.trim()),
		250,
	);

	const list = useCompanyList({ q: debounced, tag, relation });
	const tags = useCompanyTags();
	const { createCompany } = useCompanyMutations();
	const [formOpen, setFormOpen] = useState(false);
	const [formErrors, setFormErrors] = useState<Record<string, string>>({});

	const companies = useMemo(
		() => list.data?.pages.flatMap((p) => p.data) ?? [],
		[list.data],
	);

	const setFilter = (next: { tag?: string; relation?: string }) => {
		const params: Record<string, string> = {};
		if (next.tag) params.tag = next.tag;
		if (next.relation) params.relation = next.relation;
		setSearchParams(params);
	};

	function handleCreate(fields: CompanyFields) {
		setFormErrors({});
		createCompany.mutate(fields, {
			onSuccess: (c) => {
				setFormOpen(false);
				navigate(`/companies/${c.id}`);
			},
			onError: (err) => {
				const fieldsErr = fieldViolations(err);
				// 409 — название занято: показываем у поля
				setFormErrors(
					Object.keys(fieldsErr).length
						? fieldsErr
						: { name: "Компания с таким названием уже есть" },
				);
			},
		});
	}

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
						placeholder="Название, сфера, ИНН, телефон…"
						aria-label="Поиск компаний"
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
					+ Новая компания
				</button>
			</div>

			<div className={s.filters}>
				<select
					className={s.select}
					aria-label="Кем приходится"
					value={relation}
					onChange={(e) => setFilter({ tag, relation: e.target.value })}
				>
					<option value="">Все отношения</option>
					{RELATIONS.map((r) => (
						<option key={r} value={r}>
							{RELATION_LABELS[r]}
						</option>
					))}
				</select>
				{tags.data?.map((t) => (
					<button
						key={t.name}
						type="button"
						className={`${s.chip} ${tag === t.name ? s.chipActive : ""}`}
						onClick={() =>
							setFilter({ relation, tag: tag === t.name ? "" : t.name })
						}
					>
						{t.name}
						<span className={s.chipCount}>{t.count}</span>
					</button>
				))}
			</div>

			{list.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{list.isError && (
				<div className={s.emptyState}>Не удалось загрузить компании</div>
			)}
			{list.isSuccess && companies.length === 0 && (
				<div className={s.emptyState}>
					{debounced || tag || relation
						? "Ничего не нашлось"
						: "Компаний пока нет. Добавьте первую — или впишите компанию в карточке контакта, она появится здесь сама."}
				</div>
			)}

			{companies.length > 0 && (
				<ul className={s.card}>
					{companies.map((c) => (
						<CompanyRow key={c.id} company={c} />
					))}
				</ul>
			)}

			{list.hasNextPage && (
				<button
					type="button"
					className={s.moreBtn}
					onClick={() => list.fetchNextPage()}
					disabled={list.isFetchingNextPage}
				>
					Показать ещё
				</button>
			)}

			<CompanyFormModal
				open={formOpen}
				tagSuggestions={tags.data?.map((t) => t.name)}
				isPending={createCompany.isPending}
				serverErrors={formErrors}
				onSubmit={handleCreate}
				onClose={() => setFormOpen(false)}
			/>
		</>
	);
}

function CompanyRow({ company }: { company: Company }) {
	const sub = [
		company.industry,
		company.employeesCount > 0 ? `сотрудников: ${company.employeesCount}` : "",
	]
		.filter(Boolean)
		.join(" · ");
	return (
		<li>
			<Link to={`/companies/${company.id}`} className={s.row}>
				<CompanyLogo company={company} size={40} />
				<span className={s.info}>
					<span className={s.name}>{company.name}</span>
					{sub && <span className={s.sub}>{sub}</span>}
				</span>
				{company.relation && (
					<span
						className={`${s.relation} ${s[`relation_${company.relation}`] ?? ""}`}
					>
						{RELATION_LABELS[company.relation]}
					</span>
				)}
			</Link>
		</li>
	);
}
