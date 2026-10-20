import {
	Dialog,
	SelectField,
	type SelectOption,
	TextAreaField,
	TextField,
} from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import {
	type Company,
	type CompanyFields,
	type CompanyRelation,
	EMPTY_REQUISITES,
	RELATION_LABELS,
	RELATIONS,
	type Requisites,
} from "@/entities/company";
import type { Channel, Messenger } from "@/shared/model";
import {
	ChannelListEditor,
	type Keyed,
	keyed,
	MessengerListEditor,
	TagsEditor,
	unkeyed,
} from "@/shared/ui-kit/channels";
import s from "./CompanyFormModal.module.css";

const RELATION_OPTIONS: SelectOption<CompanyRelation>[] = [
	{ value: "", label: "Не указано" },
	...RELATIONS.map((r) => ({ value: r, label: RELATION_LABELS[r] })),
];

const REQUISITE_FIELDS: {
	key: keyof Requisites;
	label: string;
	placeholder?: string;
	wide?: boolean;
}[] = [
	{
		key: "legalName",
		label: "Юридическое название",
		placeholder: "ООО «Ромашка»",
		wide: true,
	},
	{ key: "inn", label: "ИНН", placeholder: "10 или 12 цифр" },
	{ key: "kpp", label: "КПП" },
	{ key: "ogrn", label: "ОГРН / ОГРНИП" },
	{ key: "bik", label: "БИК" },
	{ key: "legalAddress", label: "Юридический адрес", wide: true },
	{ key: "bankName", label: "Банк", wide: true },
	{ key: "account", label: "Расчётный счёт" },
	{ key: "corrAccount", label: "Корр. счёт" },
];

interface Props {
	open: boolean;
	initial?: Company;
	tagSuggestions?: string[];
	isPending?: boolean;
	serverErrors?: Record<string, string>;
	onSubmit: (fields: CompanyFields) => void;
	onClose: () => void;
}

export function CompanyFormModal({ open, ...rest }: Props) {
	if (!open) return null;
	return <CompanyForm {...rest} />;
}

interface Draft {
	name: string;
	website: string;
	industry: string;
	description: string;
	relation: CompanyRelation;
	phones: Keyed<Channel>[];
	emails: Keyed<Channel>[];
	messengers: Keyed<Messenger>[];
	addresses: Keyed<Channel>[];
	tags: string[];
	requisites: Requisites;
}

function toDraft(c?: Company): Draft {
	return {
		name: c?.name ?? "",
		website: c?.website ?? "",
		industry: c?.industry ?? "",
		description: c?.description ?? "",
		relation: c?.relation ?? "",
		phones: (c?.phones.length
			? c.phones
			: [{ label: "приёмная", value: "" }]
		).map(keyed),
		emails: (c?.emails.length ? c.emails : [{ label: "общая", value: "" }]).map(
			keyed,
		),
		messengers: (c?.messengers ?? []).map(keyed),
		addresses: (c?.addresses ?? []).map(keyed),
		tags: c?.tags ?? [],
		requisites: c?.requisites ?? EMPTY_REQUISITES,
	};
}

function CompanyForm({
	initial,
	tagSuggestions = [],
	isPending = false,
	serverErrors = {},
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [d, setD] = useState(() => toDraft(initial));
	const [clientError, setClientError] = useState<string | null>(null);
	const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
	// реквизиты открыты, если они уже есть или сервер ругается на них
	const [showRequisites, setShowRequisites] = useState(
		() =>
			Object.values(initial?.requisites ?? {}).some(Boolean) ||
			Object.keys(serverErrors).some((k) => k.startsWith("requisites.")),
	);

	const err = (path: string) =>
		touched.has(path) ? undefined : serverErrors[path];
	const patch = (next: Partial<Draft>, path?: string) => {
		setD((cur) => ({ ...cur, ...next }));
		if (path)
			setTouched((prev) => (prev.has(path) ? prev : new Set(prev).add(path)));
		setClientError(null);
	};
	const requisitesHaveErrors = REQUISITE_FIELDS.some((f) =>
		err(`requisites.${toSnake(f.key)}`),
	);

	function submit() {
		if (isPending) return;
		if (!d.name.trim()) {
			setClientError("Название обязательно");
			return;
		}
		setTouched(new Set());
		onSubmit({
			name: d.name,
			website: d.website,
			industry: d.industry,
			description: d.description,
			relation: d.relation,
			phones: d.phones.filter((p) => p.value.trim()).map(unkeyed),
			emails: d.emails.filter((e) => e.value.trim()).map(unkeyed),
			messengers: d.messengers.filter((m) => m.value.trim()).map(unkeyed),
			addresses: d.addresses.filter((a) => a.value.trim()).map(unkeyed),
			tags: d.tags,
			requisites: d.requisites,
		});
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={600}>
			<Dialog.Header>
				<Dialog.Title>
					{initial ? "Изменить компанию" : "Новая компания"}
				</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<Field error={err("name") ?? clientError ?? undefined}>
					<TextField
						label="Название"
						value={d.name}
						onChange={(e) => patch({ name: e.target.value }, "name")}
						autoFocus={!initial}
					/>
				</Field>
				<div className={s.row}>
					<Field error={err("industry")}>
						<TextField
							label="Сфера деятельности"
							placeholder="IT, медицина, ремонт…"
							value={d.industry}
							onChange={(e) => patch({ industry: e.target.value }, "industry")}
						/>
					</Field>
					<Field error={err("relation")}>
						<SelectField
							label="Кем приходится"
							options={RELATION_OPTIONS}
							value={d.relation}
							onChange={(e) =>
								patch(
									{ relation: e.target.value as CompanyRelation },
									"relation",
								)
							}
						/>
					</Field>
				</div>
				<Field error={err("website")}>
					<TextField
						label="Сайт"
						inputMode="url"
						placeholder="example.ru"
						value={d.website}
						onChange={(e) => patch({ website: e.target.value }, "website")}
					/>
				</Field>
				<Field error={err("description")}>
					<TextAreaField
						label="Чем занимается"
						rows={4}
						placeholder="Что делает компания, чем полезна. Можно Markdown."
						value={d.description}
						onChange={(e) =>
							patch({ description: e.target.value }, "description")
						}
					/>
				</Field>

				<ChannelListEditor
					title="Телефоны"
					path="phones"
					items={d.phones}
					labels={["приёмная", "поддержка", "бухгалтерия", "отдел продаж"]}
					inputType="tel"
					placeholder="+7 495 000-00-00"
					addLabel="+ телефон"
					errors={err}
					onChange={(phones, path) => patch({ phones }, path)}
				/>
				<ChannelListEditor
					title="Почта"
					path="emails"
					items={d.emails}
					labels={["общая", "поддержка", "бухгалтерия"]}
					inputType="email"
					placeholder="info@example.ru"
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
					labels={["офис", "склад", "производство"]}
					inputType="text"
					placeholder="Город, улица, дом"
					addLabel="+ адрес"
					errors={err}
					onChange={(addresses, path) => patch({ addresses }, path)}
				/>
				<TagsEditor
					tags={d.tags}
					suggestions={tagSuggestions}
					placeholder="Поставщики, Москва…"
					error={err("tags")}
					onChange={(tags) => patch({ tags }, "tags")}
				/>

				<button
					type="button"
					className={s.toggle}
					aria-expanded={showRequisites || requisitesHaveErrors}
					onClick={() => setShowRequisites((v) => !v)}
				>
					{showRequisites || requisitesHaveErrors ? "▾" : "▸"} Реквизиты
				</button>
				{(showRequisites || requisitesHaveErrors) && (
					<div className={s.requisites}>
						{REQUISITE_FIELDS.map((f) => {
							const path = `requisites.${toSnake(f.key)}`;
							return (
								<div key={f.key} className={f.wide ? s.wide : undefined}>
									<Field error={err(path)}>
										<TextField
											label={f.label}
											placeholder={f.placeholder}
											value={d.requisites[f.key]}
											inputMode={f.wide ? undefined : "numeric"}
											onChange={(e) =>
												patch(
													{
														requisites: {
															...d.requisites,
															[f.key]: e.target.value,
														},
													},
													path,
												)
											}
										/>
									</Field>
								</div>
							);
						})}
					</div>
				)}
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

/** legalName → legal_name: так поля называются в ошибках сервера. */
function toSnake(key: string): string {
	return key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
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
