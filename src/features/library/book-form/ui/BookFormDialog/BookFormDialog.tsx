import {
	Dialog,
	NumberField,
	SelectField,
	TextAreaField,
	TextField,
} from "@roman-cpp/nexus-ui-kit";
import { useEffect, useRef, useState } from "react";
import {
	BOOK_AUTHOR_MAX,
	BOOK_AUTHORS_MAX,
	BOOK_DESCRIPTION_MAX,
	BOOK_STATUS_LABEL,
	BOOK_STATUSES,
	BOOK_TITLE_MAX,
	BOOK_URL_MAX,
	type Book,
	type BookStatus,
	formatBytes,
	SHELF_COLOR_VALUE,
	type Shelf,
} from "@/entities/library";
import { readPdfFile } from "@/shared/lib";
import s from "./BookFormDialog.module.css";

export interface BookFormValues {
	title: string;
	authors: string[];
	year: number | null;
	url: string;
	status: BookStatus;
	shelfIds: string[];
	description: string;
	/** PDF, выбранный при создании; при правке файла здесь нет. */
	file: File | null;
}

interface Props {
	open: boolean;
	/** null — новая книга; иначе — правка этой. */
	book: Book | null;
	shelves: Shelf[];
	isPending?: boolean;
	/** Подпись кнопки во время сохранения, например прогресс загрузки PDF. */
	pendingLabel?: string;
	/** Ошибки полей от сервера: { title: "…" }. */
	serverErrors?: Record<string, string>;
	onSubmit: (values: BookFormValues) => void;
	onClose: () => void;
}

const STATUS_OPTIONS = BOOK_STATUSES.map((value) => ({
	value,
	label: BOOK_STATUS_LABEL[value],
}));

/**
 * Новая книга или правка её карточки. У новой можно сразу выбрать PDF: из
 * него подставятся название и автор, если поля ещё пустые. Монтируется
 * только на время показа: форма начинается с исходных значений.
 */
export function BookFormDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <FormDialog {...rest} />;
}

function FormDialog({
	book,
	shelves,
	isPending = false,
	pendingLabel = "Сохраняем…",
	serverErrors = {},
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [title, setTitle] = useState(book?.title ?? "");
	const [authors, setAuthors] = useState(book?.authors.join(", ") ?? "");
	const [year, setYear] = useState<number | null>(book?.year ?? null);
	const [url, setUrl] = useState(book?.url ?? "");
	const [status, setStatus] = useState<BookStatus>(book?.status ?? "want");
	const [shelfIds, setShelfIds] = useState<string[]>(book?.shelfIds ?? []);
	const [description, setDescription] = useState(book?.description ?? "");
	const [file, setFile] = useState<File | null>(null);
	const [touched, setTouched] = useState(false);
	const [dragOver, setDragOver] = useState(false);
	// серверные ошибки — про то, что ушло; новая отправка их перекрывает
	const [sent, setSent] = useState(false);
	const fieldRef = useRef<HTMLDivElement>(null);
	const fileRef = useRef<HTMLInputElement>(null);
	// поля, которые пользователь правил сам: метаданные PDF их не трогают
	const edited = useRef({ title: book !== null, authors: book !== null });

	const authorList = splitAuthors(authors);
	const trimmedTitle = title.trim();
	const trimmedUrl = url.trim();
	const server = sent ? serverErrors : {};

	// проверки на месте: с ними форма не отправляется
	const local = {
		title:
			(trimmedTitle === "" && "Название обязательно") ||
			(trimmedTitle.length > BOOK_TITLE_MAX &&
				`Не длиннее ${BOOK_TITLE_MAX} символов`),
		authors:
			(authorList.length > BOOK_AUTHORS_MAX &&
				`Не больше ${BOOK_AUTHORS_MAX} авторов`) ||
			(authorList.some((a) => a.length > BOOK_AUTHOR_MAX) &&
				`Имя автора — не длиннее ${BOOK_AUTHOR_MAX} символов`),
		url:
			(trimmedUrl !== "" &&
				!/^https?:\/\/\S+$/i.test(trimmedUrl) &&
				"Ссылка должна начинаться с http:// или https://") ||
			(trimmedUrl.length > BOOK_URL_MAX &&
				`Не длиннее ${BOOK_URL_MAX} символов`),
		year: year !== null && (year < 0 || year > 3000) && "Год от 0 до 3000",
		description:
			description.trim().length > BOOK_DESCRIPTION_MAX &&
			`Не длиннее ${BOOK_DESCRIPTION_MAX} символов`,
	};
	const hasLocalErrors = Object.values(local).some(Boolean);
	// пустое название подсвечивается, только когда поле уже трогали
	const errors = {
		title: (touched && local.title) || server.title,
		authors: local.authors || server.authors,
		url: local.url || server.url,
		year: local.year || server.year,
		description: local.description || server.description,
		shelfIds: server.shelf_ids,
	};

	useEffect(() => {
		// Dialog ставит фокус на крестик; полю названия он нужнее
		if (book) fieldRef.current?.querySelector("input")?.focus();
	}, [book]);

	async function pickFile(next: File | null) {
		setFile(next);
		if (!next) return;
		const info = await readPdfFile(next);
		if (!info) return;
		if (!edited.current.title && info.title) setTitle(info.title);
		if (!edited.current.authors && info.author) setAuthors(info.author);
		if (!edited.current.title && !info.title) {
			setTitle(next.name.replace(/\.pdf$/i, "").replace(/[_]+/g, " "));
		}
	}

	function submit() {
		setTouched(true);
		if (isPending || hasLocalErrors) return;
		setSent(true);
		onSubmit({
			title: trimmedTitle,
			authors: authorList,
			year,
			url: trimmedUrl,
			status,
			shelfIds,
			description: description.trim(),
			file,
		});
	}

	function toggleShelf(id: string) {
		setShelfIds((ids) =>
			ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
		);
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={600}>
			<Dialog.Header>
				<Dialog.Title>{book ? "Изменить книгу" : "Новая книга"}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				{!book && (
					<div className={s.field}>
						<span className={s.label}>Файл PDF</span>
						{file ? (
							<div className={s.file}>
								<span className={s.fileIcon} aria-hidden="true">
									PDF
								</span>
								<span className={s.fileName}>{file.name}</span>
								<span className={s.fileSize}>{formatBytes(file.size)}</span>
								<button
									type="button"
									className={s.fileRemove}
									onClick={() => pickFile(null)}
									disabled={isPending}
								>
									Убрать
								</button>
							</div>
						) : (
							<button
								type="button"
								className={`${s.drop} ${dragOver ? s.dropOver : ""}`}
								onClick={() => fileRef.current?.click()}
								onDragOver={(e) => {
									e.preventDefault();
									setDragOver(true);
								}}
								onDragLeave={() => setDragOver(false)}
								onDrop={(e) => {
									e.preventDefault();
									setDragOver(false);
									pickFile(e.dataTransfer.files[0] ?? null);
								}}
							>
								<strong>Перетащите PDF сюда</strong> или выберите файл
								<span className={s.dropHint}>
									Необязательно: книге хватит и ссылки
								</span>
							</button>
						)}
						<input
							ref={fileRef}
							type="file"
							accept="application/pdf,.pdf"
							hidden
							onChange={(e) => {
								pickFile(e.target.files?.[0] ?? null);
								e.target.value = "";
							}}
						/>
					</div>
				)}

				<div ref={fieldRef} className={s.field}>
					<TextField
						label="Название"
						value={title}
						placeholder="Например, Мастер и Маргарита"
						onChange={(e) => {
							edited.current.title = true;
							setTitle(e.target.value);
						}}
						onBlur={() => setTouched(true)}
						aria-invalid={Boolean(errors.title)}
					/>
					{errors.title && <p className={s.error}>{errors.title}</p>}
				</div>

				<div className={s.field}>
					<TextField
						label="Авторы"
						value={authors}
						placeholder="Через запятую"
						onChange={(e) => {
							edited.current.authors = true;
							setAuthors(e.target.value);
						}}
						aria-invalid={Boolean(errors.authors)}
					/>
					{errors.authors && <p className={s.error}>{errors.authors}</p>}
				</div>

				<div className={s.field}>
					<TextField
						label="Ссылка на книгу"
						type="url"
						inputMode="url"
						value={url}
						placeholder="https://…"
						onChange={(e) => setUrl(e.target.value)}
						aria-invalid={Boolean(errors.url)}
					/>
					{errors.url && <p className={s.error}>{errors.url}</p>}
				</div>

				<div className={s.row}>
					<div className={s.field}>
						<SelectField
							label="Статус"
							options={STATUS_OPTIONS}
							value={status}
							onChange={(e) => setStatus(e.target.value as BookStatus)}
						/>
					</div>
					<div className={s.field}>
						<NumberField
							label="Год издания"
							value={year}
							onChange={setYear}
							min={0}
							max={3000}
							error={errors.year || null}
						/>
					</div>
				</div>

				{shelves.length > 0 && (
					<fieldset className={s.shelves}>
						<legend className={s.label}>Полки</legend>
						{shelves.map((shelf) => {
							const on = shelfIds.includes(shelf.id);
							return (
								<button
									key={shelf.id}
									type="button"
									aria-pressed={on}
									className={`${s.shelf} ${on ? s.shelfActive : ""}`}
									onClick={() => toggleShelf(shelf.id)}
								>
									<span
										className={s.shelfDot}
										style={{ background: SHELF_COLOR_VALUE[shelf.color] }}
										aria-hidden="true"
									/>
									{shelf.name}
								</button>
							);
						})}
						{errors.shelfIds && <p className={s.error}>{errors.shelfIds}</p>}
					</fieldset>
				)}

				<div className={s.field}>
					<TextAreaField
						label="Аннотация"
						value={description}
						rows={4}
						placeholder="О чём книга — пара строк, чтобы вспомнить"
						onChange={(e) => setDescription(e.target.value)}
					/>
					{errors.description && (
						<p className={s.error}>{errors.description}</p>
					)}
				</div>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={isPending}>
					{isPending ? pendingLabel : book ? "Сохранить" : "Добавить"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}

/** «Ильф, Петров» → ["Ильф", "Петров"]; пустые и повторы — прочь. */
function splitAuthors(raw: string): string[] {
	const out: string[] = [];
	for (const part of raw.split(/[,;\n]/)) {
		const name = part.trim();
		if (name && !out.some((a) => a.toLowerCase() === name.toLowerCase())) {
			out.push(name);
		}
	}
	return out;
}
