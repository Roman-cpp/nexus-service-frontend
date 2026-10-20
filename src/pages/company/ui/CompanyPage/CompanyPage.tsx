import { ConfirmDialog } from "@roman-cpp/nexus-ui-kit";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { lazy, Suspense, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "@/core/toast";
import {
	type CompanyDetails,
	type CompanyFields,
	companyKeys,
	RELATION_LABELS,
	requisiteRows,
	requisitesText,
	useCompany,
	useCompanyMutations,
	useCompanyNames,
	useCompanyTags,
	websiteLabel,
} from "@/entities/company";
import {
	ContactAvatar,
	type ContactFields,
	contactKeys,
	useContactMutations,
	useContactTags,
} from "@/entities/contact";
import { CompanyFormModal } from "@/features/company/company-form";
import { CompanyLogoPicker } from "@/features/company/company-logo";
import { InteractionLog } from "@/features/company/interaction-log";
import { ContactFormModal } from "@/features/contact/contact-form";
import {
	copyToClipboard,
	fieldViolations,
	MESSENGER_LABELS,
	mapHref,
	messengerHref,
	telHref,
} from "@/shared/lib";
import { ChannelItem, ChannelItems } from "@/shared/ui-kit/channels";
import s from "./CompanyPage.module.css";

const CompanyDescription = lazy(() =>
	import("../CompanyDescription").then((m) => ({
		default: m.CompanyDescription,
	})),
);

export function CompanyPage() {
	const { id = "" } = useParams();
	const company = useCompany(id);

	return (
		<>
			<Link to="/companies" className={s.back}>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M10 3.5L5.5 8l4.5 4.5" />
				</svg>
				Компании
			</Link>
			{company.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{company.isError && (
				<div className={s.emptyState}>
					{isAxiosError(company.error) && company.error.response?.status === 404
						? "Компания не найдена — возможно, её удалили."
						: "Не удалось загрузить компанию"}
				</div>
			)}
			{company.data && <CompanyView company={company.data} />}
		</>
	);
}

async function copy(value: string, title = "Скопировано") {
	const ok = await copyToClipboard(value);
	toast(
		ok
			? { title, variant: "success" }
			: { title: "Не удалось скопировать", variant: "error" },
	);
}

function CompanyView({ company }: { company: CompanyDetails }) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { replaceCompany, deleteCompany } = useCompanyMutations();
	const { createContact } = useContactMutations();
	const companyTags = useCompanyTags();
	const contactTags = useContactTags();
	const companyNames = useCompanyNames();

	const [editOpen, setEditOpen] = useState(false);
	const [editErrors, setEditErrors] = useState<Record<string, string>>({});
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [employeeOpen, setEmployeeOpen] = useState(false);
	const [employeeErrors, setEmployeeErrors] = useState<Record<string, string>>(
		{},
	);

	const requisites = requisiteRows(company.requisites);
	const hasChannels =
		company.phones.length +
			company.emails.length +
			company.messengers.length +
			company.addresses.length >
		0;
	const subtitle = [
		company.industry,
		company.relation ? RELATION_LABELS[company.relation] : "",
	]
		.filter(Boolean)
		.join(" · ");

	/** Подписи компании у контактов поменялись — их списки перечитываются. */
	const refreshContacts = () =>
		queryClient.invalidateQueries({ queryKey: contactKeys.all });

	function handleEdit(fields: CompanyFields) {
		setEditErrors({});
		replaceCompany.mutate(
			{ id: company.id, fields },
			{
				onSuccess: () => {
					setEditOpen(false);
					refreshContacts();
				},
				onError: (err) => {
					const fieldsErr = fieldViolations(err);
					setEditErrors(
						Object.keys(fieldsErr).length
							? fieldsErr
							: { name: "Компания с таким названием уже есть" },
					);
				},
			},
		);
	}

	function handleAddEmployee(fields: ContactFields) {
		setEmployeeErrors({});
		createContact.mutate(fields, {
			onSuccess: () => {
				setEmployeeOpen(false);
				queryClient.invalidateQueries({ queryKey: companyKeys.all });
				toast({ title: "Сотрудник добавлен", variant: "success" });
			},
			onError: (err) => setEmployeeErrors(fieldViolations(err)),
		});
	}

	return (
		<>
			<section className={s.card}>
				<div className={s.head}>
					<CompanyLogoPicker company={company} />
					<div className={s.headText}>
						<h1 className={s.name}>{company.name}</h1>
						{subtitle && <div className={s.subtitle}>{subtitle}</div>}
						{company.website && (
							<a
								className={s.website}
								href={company.website}
								target="_blank"
								rel="noopener noreferrer"
							>
								{websiteLabel(company.website)}
							</a>
						)}
						<div className={s.headActions}>
							<button
								type="button"
								className={s.btn}
								onClick={() => {
									setEditErrors({});
									setEditOpen(true);
								}}
							>
								Изменить
							</button>
							<button
								type="button"
								className={`${s.btn} ${s.btnDanger}`}
								onClick={() => setDeleteOpen(true)}
							>
								Удалить
							</button>
						</div>
					</div>
				</div>
				{company.description && (
					<div className={s.description}>
						<Suspense
							fallback={<p className={s.muted}>{company.description}</p>}
						>
							<CompanyDescription content={company.description} />
						</Suspense>
					</div>
				)}
				{company.tags.length > 0 && (
					<div className={s.tags}>
						{company.tags.map((t) => (
							<Link
								key={t}
								to={`/companies?tag=${encodeURIComponent(t)}`}
								className={s.tag}
							>
								{t}
							</Link>
						))}
					</div>
				)}
			</section>

			{hasChannels && (
				<section className={s.card}>
					<h2 className={s.sectionTitle}>Связь</h2>
					<ChannelItems>
						{company.phones.map((p) => (
							<ChannelItem
								key={`p:${p.label}:${p.value}`}
								label={p.label || "телефон"}
								value={p.value}
								href={telHref(p.value)}
								onCopy={() => copy(p.value)}
							/>
						))}
						{company.emails.map((e) => (
							<ChannelItem
								key={`e:${e.label}:${e.value}`}
								label={e.label || "почта"}
								value={e.value}
								href={`mailto:${e.value}`}
								onCopy={() => copy(e.value)}
							/>
						))}
						{company.messengers.map((m) => (
							<ChannelItem
								key={`m:${m.type}:${m.value}`}
								label={MESSENGER_LABELS[m.type]}
								value={m.value}
								href={messengerHref(m)}
								external
								onCopy={() => copy(m.value)}
							/>
						))}
						{company.addresses.map((a) => (
							<ChannelItem
								key={`a:${a.label}:${a.value}`}
								label={a.label || "адрес"}
								value={a.value}
								href={mapHref(a.value)}
								external
								actionLabel="На карте"
								onCopy={() => copy(a.value)}
							/>
						))}
					</ChannelItems>
				</section>
			)}

			<section className={s.card}>
				<div className={s.sectionHead}>
					<h2 className={s.sectionTitle}>
						Сотрудники
						{company.employees.length > 0 && ` · ${company.employees.length}`}
					</h2>
					<button
						type="button"
						className={s.linkBtn}
						onClick={() => {
							setEmployeeErrors({});
							setEmployeeOpen(true);
						}}
					>
						+ Добавить сотрудника
					</button>
				</div>
				{company.employees.length === 0 ? (
					<p className={s.muted}>
						Пока никого. Сотрудником становится контакт, у которого указана эта
						компания.
					</p>
				) : (
					<ul className={s.employees}>
						{company.employees.map((e) => (
							<li key={e.id} className={s.employee}>
								<Link to={`/contacts/${e.id}`} className={s.employeeLink}>
									<ContactAvatar
										contact={{ ...e, company: company.name }}
										size={34}
									/>
									<span className={s.employeeInfo}>
										<span className={s.employeeName}>
											{`${e.firstName} ${e.lastName}`.trim() || company.name}
										</span>
										{(e.position || e.phones[0]) && (
											<span className={s.employeeSub}>
												{e.position || e.phones[0]?.value}
											</span>
										)}
									</span>
								</Link>
								{e.phones[0] && (
									<a
										className={s.call}
										href={telHref(e.phones[0].value)}
										title={`Позвонить: ${e.phones[0].value}`}
									>
										<span className={s.srOnly}>
											Позвонить: {e.phones[0].value}
										</span>
										<svg viewBox="0 0 16 16" aria-hidden="true">
											<path d="M5.5 2.5l1.5 3-1.5 1a7 7 0 003.5 3.5l1-1.5 3 1.5v2a1.5 1.5 0 01-1.5 1.5A10.5 10.5 0 012 4a1.5 1.5 0 011.5-1.5z" />
										</svg>
									</a>
								)}
							</li>
						))}
					</ul>
				)}
			</section>

			{requisites.length > 0 && (
				<section className={s.card}>
					<div className={s.sectionHead}>
						<h2 className={s.sectionTitle}>Реквизиты</h2>
						<button
							type="button"
							className={s.linkBtn}
							onClick={() =>
								copy(
									requisitesText(company.requisites),
									"Реквизиты скопированы",
								)
							}
						>
							Скопировать все
						</button>
					</div>
					<ChannelItems>
						{requisites.map((r) => (
							<ChannelItem
								key={r.key}
								label={r.label}
								value={r.value}
								href={null}
								onCopy={() => copy(r.value)}
							/>
						))}
					</ChannelItems>
				</section>
			)}

			<InteractionLog companyId={company.id} employees={company.employees} />

			<CompanyFormModal
				open={editOpen}
				initial={company}
				tagSuggestions={companyTags.data?.map((t) => t.name)}
				isPending={replaceCompany.isPending}
				serverErrors={editErrors}
				onSubmit={handleEdit}
				onClose={() => setEditOpen(false)}
			/>

			<ContactFormModal
				open={employeeOpen}
				defaultCompany={{ id: company.id, name: company.name }}
				companySuggestions={companyNames.data}
				tagSuggestions={contactTags.data?.map((t) => t.name)}
				isPending={createContact.isPending}
				serverErrors={employeeErrors}
				onSubmit={handleAddEmployee}
				onClose={() => setEmployeeOpen(false)}
			/>

			<ConfirmDialog
				open={deleteOpen}
				title="Удалить компанию?"
				description={`«${company.name}» будет удалена вместе с журналом. Контакты сотрудников останутся.`}
				confirmLabel="Удалить"
				onConfirm={() =>
					deleteCompany.mutate(company.id, {
						onSuccess: () => {
							refreshContacts();
							toast({ title: "Компания удалена", variant: "success" });
							navigate("/companies", { replace: true });
						},
						onError: () =>
							toast({ title: "Не удалось удалить", variant: "error" }),
					})
				}
				onCancel={() => setDeleteOpen(false)}
			/>
		</>
	);
}
