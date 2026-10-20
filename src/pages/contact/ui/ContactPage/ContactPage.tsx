import { ConfirmDialog } from "@roman-cpp/nexus-ui-kit";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "@/core/toast";
import { companyKeys, useCompanyNames } from "@/entities/company";
import {
	BIRTHDAY_REMIND_OPTIONS,
	type Contact,
	type ContactFields,
	contactName,
	contactToFields,
	formatAge,
	formatBirthday,
	nextBirthday,
	useContact,
	useContactMutations,
	useContactTags,
} from "@/entities/contact";
import { ContactFormModal } from "@/features/contact/contact-form";
import { ContactPhotoPicker } from "@/features/contact/contact-photo";
import { PushHint } from "@/features/push-notifications";
import {
	copyToClipboard,
	fieldViolations,
	MESSENGER_LABELS,
	mapHref,
	messengerHref,
	telHref,
} from "@/shared/lib";
import { ChannelItem, ChannelItems } from "@/shared/ui-kit/channels";
import s from "./ContactPage.module.css";

export function ContactPage() {
	const { id = "" } = useParams();
	const contact = useContact(id);

	return (
		<>
			<Link to="/contacts" className={s.back}>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M10 3.5L5.5 8l4.5 4.5" />
				</svg>
				Контакты
			</Link>

			{contact.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{contact.isError && (
				<div className={s.emptyState}>
					{isAxiosError(contact.error) && contact.error.response?.status === 404
						? "Контакт не найден — возможно, его удалили."
						: "Не удалось загрузить контакт"}
				</div>
			)}
			{contact.data && <ContactView contact={contact.data} />}
		</>
	);
}

function ContactView({ contact }: { contact: Contact }) {
	const navigate = useNavigate();
	const { replaceContact, deleteContact } = useContactMutations();
	const tags = useContactTags();
	const companyNames = useCompanyNames();
	const queryClient = useQueryClient();
	const [editOpen, setEditOpen] = useState(false);
	const [editErrors, setEditErrors] = useState<Record<string, string>>({});
	const [deleteOpen, setDeleteOpen] = useState(false);

	const name = contactName(contact);
	// компания-ссылка — только если контакт назван не ею самой
	const showCompany = Boolean(contact.companyId && contact.company !== name);
	const hasChannels =
		contact.phones.length +
			contact.emails.length +
			contact.messengers.length +
			contact.addresses.length >
		0;

	function handleEdit(fields: ContactFields) {
		setEditErrors({});
		replaceContact.mutate(
			{ id: contact.id, fields },
			{
				onSuccess: () => {
					// компания могла смениться или завестись — обе карточки устарели
					queryClient.invalidateQueries({ queryKey: companyKeys.all });
					setEditOpen(false);
				},
				onError: (err) => {
					const fieldsErr = fieldViolations(err);
					setEditErrors(fieldsErr);
					if (Object.keys(fieldsErr).length === 0) {
						toast({ title: "Не удалось сохранить", variant: "error" });
					}
				},
			},
		);
	}

	function toggleFavorite() {
		replaceContact.mutate(
			{
				id: contact.id,
				fields: { ...contactToFields(contact), favorite: !contact.favorite },
			},
			{
				onError: () =>
					toast({ title: "Не удалось сохранить", variant: "error" }),
			},
		);
	}

	async function copy(value: string) {
		const ok = await copyToClipboard(value);
		toast(
			ok
				? { title: "Скопировано", variant: "success" }
				: { title: "Не удалось скопировать", variant: "error" },
		);
	}

	return (
		<>
			<section className={s.card}>
				<div className={s.head}>
					<ContactPhotoPicker contact={contact} size={88} />
					<div className={s.headText}>
						<h1 className={s.name}>{name}</h1>
						{(showCompany || contact.position) && (
							<div className={s.subtitle}>
								{showCompany && (
									<Link
										to={`/companies/${contact.companyId}`}
										className={s.companyLink}
									>
										{contact.company}
									</Link>
								)}
								{showCompany && contact.position && " · "}
								{contact.position}
							</div>
						)}
						<div className={s.headActions}>
							<button
								type="button"
								className={`${s.btn} ${contact.favorite ? s.btnFavorite : ""}`}
								onClick={toggleFavorite}
								aria-pressed={contact.favorite}
							>
								{contact.favorite ? "★ В избранном" : "☆ В избранное"}
							</button>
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
			</section>

			<section className={s.card}>
				<h2 className={s.sectionTitle}>Связь</h2>
				{!hasChannels && (
					<p className={s.muted}>
						Пока ни телефона, ни почты.{" "}
						<button
							type="button"
							className={s.linkBtn}
							onClick={() => setEditOpen(true)}
						>
							Добавить
						</button>
					</p>
				)}
				<ChannelItems>
					{contact.phones.map((p) => (
						<ChannelItem
							key={`p:${p.label}:${p.value}`}
							label={p.label || "телефон"}
							value={p.value}
							href={telHref(p.value)}
							onCopy={() => copy(p.value)}
						/>
					))}
					{contact.emails.map((e) => (
						<ChannelItem
							key={`e:${e.label}:${e.value}`}
							label={e.label || "почта"}
							value={e.value}
							href={`mailto:${e.value}`}
							onCopy={() => copy(e.value)}
						/>
					))}
					{contact.messengers.map((m) => (
						<ChannelItem
							key={`m:${m.type}:${m.value}`}
							label={MESSENGER_LABELS[m.type]}
							value={m.value}
							href={messengerHref(m)}
							external
							onCopy={() => copy(m.value)}
						/>
					))}
					{contact.addresses.map((a) => (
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

			{contact.birthday && <BirthdayCard contact={contact} />}

			{(contact.tags.length > 0 || contact.note) && (
				<section className={s.card}>
					{contact.tags.length > 0 && (
						<>
							<h2 className={s.sectionTitle}>Теги</h2>
							<div className={s.tags}>
								{contact.tags.map((t) => (
									<Link
										key={t}
										to={`/contacts?tag=${encodeURIComponent(t)}`}
										className={s.tag}
									>
										{t}
									</Link>
								))}
							</div>
						</>
					)}
					{contact.note && (
						<>
							<h2 className={s.sectionTitle}>Заметка</h2>
							<p className={s.note}>{contact.note}</p>
						</>
					)}
				</section>
			)}

			<ContactFormModal
				open={editOpen}
				initial={contact}
				tagSuggestions={tags.data?.map((t) => t.name)}
				companySuggestions={companyNames.data}
				isPending={replaceContact.isPending}
				serverErrors={editErrors}
				onSubmit={handleEdit}
				onClose={() => setEditOpen(false)}
			/>

			<ConfirmDialog
				open={deleteOpen}
				title="Удалить контакт?"
				description={`«${name}» будет удалён вместе с фото. Отменить это нельзя.`}
				confirmLabel="Удалить"
				onConfirm={() =>
					deleteContact.mutate(contact.id, {
						onSuccess: () => {
							toast({ title: "Контакт удалён", variant: "success" });
							navigate("/contacts", { replace: true });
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

function BirthdayCard({ contact }: { contact: Contact }) {
	const birthday = contact.birthday ?? "";
	const next = nextBirthday(birthday);
	const remind = BIRTHDAY_REMIND_OPTIONS.find(
		(o) => o.value === contact.birthdayRemindDays,
	);

	let when = "";
	if (next) {
		const turns =
			next.turns !== null ? `, исполнится ${formatAge(next.turns)}` : "";
		when =
			next.inDays === 0
				? `Сегодня!${next.turns !== null ? ` Исполняется ${formatAge(next.turns)}` : ""}`
				: next.inDays === 1
					? `Завтра${turns}`
					: `Через ${next.inDays} дн.${turns}`;
	}

	return (
		<section className={s.card}>
			<h2 className={s.sectionTitle}>День рождения</h2>
			<div className={s.birthday}>
				<span className={s.birthdayDate}>{formatBirthday(birthday)}</span>
				{when && (
					<span className={next?.inDays === 0 ? s.birthdayToday : s.muted}>
						{when}
					</span>
				)}
			</div>
			<p className={s.muted}>
				Напоминание:{" "}
				{remind && remind.value !== null
					? remind.label.toLowerCase()
					: "не напоминать"}
			</p>
			{contact.birthdayRemindDays !== null && <PushHint />}
		</section>
	);
}
