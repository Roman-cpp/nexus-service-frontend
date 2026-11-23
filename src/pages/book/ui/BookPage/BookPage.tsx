import {
	anchorFromElement,
	ConfirmDialog,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { MarkdownEditor } from "@roman-cpp/nexus-ui-kit/markdown";
import { isAxiosError } from "axios";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "@/core/toast";
import {
	BOOK_NOTE_MAX,
	BOOK_STATUS_LABEL,
	BOOK_STATUSES,
	type Book,
	BookCover,
	bookFileUrl,
	formatAuthors,
	formatBytes,
	formatDay,
	readingPercent,
	SHELF_COLOR_VALUE,
	type UpdateBookDTO,
	urlHost,
	useBook,
	useBookMutations,
	usePageMarks,
	useShelves,
} from "@/entities/library";
import {
	BookFormDialog,
	type BookFormValues,
} from "@/features/library/book-form";
import {
	uploadErrorMessage,
	useUploadBookPdf,
} from "@/features/library/upload-pdf";
import {
	fieldViolations,
	fitImage,
	renderPdfCover,
	useDebouncedCallback,
} from "@/shared/lib";
import s from "./BookPage.module.css";

/** Пауза в наборе, после которой заметка сохраняется. */
const NOTE_AUTOSAVE_DELAY = 800;
/** Своя обложка ужимается до этой ширины — как обложка из PDF. */
const COVER_WIDTH = 480;

export function BookPage() {
	const { id = "" } = useParams();
	const book = useBook(id);

	return (
		<div className={s.page}>
			<Link to="/library" className={s.back}>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M10 3.5L5.5 8l4.5 4.5" />
				</svg>
				Библиотека
			</Link>

			{book.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{book.isError && (
				<div className={s.emptyState}>
					{isAxiosError(book.error) && book.error.response?.status === 404
						? "Книга не найдена — возможно, её удалили."
						: "Не удалось загрузить книгу"}
				</div>
			)}
			{/* key: другая книга — свежий черновик заметки */}
			{book.data && <BookView key={book.data.id} book={book.data} />}
		</div>
	);
}

function BookView({ book }: { book: Book }) {
	const navigate = useNavigate();
	const shelves = useShelves();
	const marks = usePageMarks(book.file ? book.id : "");
	const { updateBook, deleteBook, deletePdf, uploadCover, deleteCover } =
		useBookMutations();
	const upload = useUploadBookPdf();

	const [editOpen, setEditOpen] = useState(false);
	const [editErrors, setEditErrors] = useState<Record<string, string>>({});
	const [menu, setMenu] = useState<ContextMenuAnchor | null>(null);
	const [confirm, setConfirm] = useState<"book" | "pdf" | "replace" | null>(
		null,
	);
	const [dragOver, setDragOver] = useState(false);
	const pdfInput = useRef<HTMLInputElement>(null);
	const coverInput = useRef<HTMLInputElement>(null);

	const percent = readingPercent(book);
	const bookShelves = (shelves.data ?? []).filter((sh) =>
		book.shelfIds.includes(sh.id),
	);

	function update(dto: UpdateBookDTO, failure = "Не удалось сохранить") {
		updateBook.mutate(
			{ id: book.id, dto },
			{ onError: () => toast({ title: failure, variant: "error" }) },
		);
	}

	function handleEdit(values: BookFormValues) {
		setEditErrors({});
		updateBook.mutate(
			{
				id: book.id,
				dto: {
					title: values.title,
					authors: values.authors,
					year: values.year,
					url: values.url,
					status: values.status,
					shelfIds: values.shelfIds,
					description: values.description,
				},
			},
			{
				onSuccess: () => setEditOpen(false),
				onError: (err) => {
					const fields = fieldViolations(err);
					setEditErrors(fields);
					if (Object.keys(fields).length === 0) {
						toast({ title: "Не удалось сохранить", variant: "error" });
					}
				},
			},
		);
	}

	function uploadPdf(file: File) {
		upload.mutate(
			{ bookId: book.id, file, makeCover: !book.cover },
			{
				onSuccess: () => toast({ title: "PDF загружен", variant: "success" }),
				onError: (err) =>
					toast({ title: uploadErrorMessage(err), variant: "error" }),
			},
		);
	}

	async function setCoverFromFile(file: File) {
		try {
			const cover = await fitImage(file, COVER_WIDTH);
			uploadCover.mutate(
				{ id: book.id, cover },
				{
					onError: (err) =>
						toast({
							title: fieldViolations(err).file ?? "Не удалось сменить обложку",
							variant: "error",
						}),
				},
			);
		} catch {
			toast({ title: "Это не картинка", variant: "error" });
		}
	}

	async function setCoverFromPdf() {
		const cover = await renderPdfCover({ url: bookFileUrl(book.id) });
		if (!cover) {
			toast({ title: "Не удалось нарисовать обложку", variant: "error" });
			return;
		}
		uploadCover.mutate(
			{ id: book.id, cover },
			{
				onError: () =>
					toast({ title: "Не удалось сменить обложку", variant: "error" }),
			},
		);
	}

	const resumePage =
		book.currentPage && book.currentPage > 1 ? book.currentPage : null;

	return (
		<>
			<section className={s.card}>
				<div className={s.coverCol}>
					<BookCover book={book} className={s.cover} />
				</div>

				<div className={s.info}>
					<div className={s.titleRow}>
						<div className={s.titleBlock}>
							<h1 className={s.title}>{book.title}</h1>
							{book.authors.length > 0 && (
								<p className={s.authors}>{formatAuthors(book.authors)}</p>
							)}
						</div>
						<button
							type="button"
							className={s.more}
							aria-label="Действия с книгой"
							onClick={(e) => setMenu(anchorFromElement(e.currentTarget))}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<circle cx="3.5" cy="8" r="1.2" />
								<circle cx="8" cy="8" r="1.2" />
								<circle cx="12.5" cy="8" r="1.2" />
							</svg>
						</button>
					</div>

					<div className={s.actions}>
						{book.file && (
							<Link to={`/library/${book.id}/read`} className={s.primary}>
								{resumePage ? `Продолжить — стр. ${resumePage}` : "Читать"}
							</Link>
						)}
						{book.url && (
							<a
								href={book.url}
								target="_blank"
								rel="noopener noreferrer"
								className={book.file ? s.btn : s.primary}
							>
								Открыть на {urlHost(book.url)}
							</a>
						)}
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
					</div>

					{percent !== null && (
						<div className={s.progress}>
							<span className={s.bar} aria-hidden="true">
								<span className={s.barFill} style={{ width: `${percent}%` }} />
							</span>
							<span>
								стр. {book.currentPage} из {book.pageCount} · {percent}%
							</span>
						</div>
					)}

					<fieldset className={s.statuses} aria-label="Статус">
						{BOOK_STATUSES.map((status) => (
							<button
								key={status}
								type="button"
								aria-pressed={book.status === status}
								className={`${s.chip} ${book.status === status ? s.chipActive : ""}`}
								onClick={() =>
									book.status !== status &&
									update({ status }, "Не удалось сменить статус")
								}
							>
								{BOOK_STATUS_LABEL[status]}
							</button>
						))}
					</fieldset>

					<Rating
						value={book.rating}
						onChange={(rating) =>
							update({ rating }, "Не удалось сохранить оценку")
						}
					/>

					<dl className={s.facts}>
						{book.year !== null && (
							<>
								<dt>Год</dt>
								<dd>{book.year}</dd>
							</>
						)}
						{book.file && (
							<>
								<dt>Файл</dt>
								<dd>
									PDF · {formatBytes(book.file.size)}
									{book.pageCount ? ` · ${book.pageCount} стр.` : ""}
								</dd>
							</>
						)}
						{book.startedOn && (
							<>
								<dt>Начал</dt>
								<dd>{formatDay(book.startedOn)}</dd>
							</>
						)}
						{book.finishedOn && (
							<>
								<dt>Закончил</dt>
								<dd>{formatDay(book.finishedOn)}</dd>
							</>
						)}
						{bookShelves.length > 0 && (
							<>
								<dt>Полки</dt>
								<dd className={s.shelves}>
									{bookShelves.map((shelf) => (
										<Link
											key={shelf.id}
											to={`/library?shelf=${shelf.id}`}
											className={s.shelf}
										>
											<span
												className={s.dot}
												style={{ background: SHELF_COLOR_VALUE[shelf.color] }}
												aria-hidden="true"
											/>
											{shelf.name}
										</Link>
									))}
								</dd>
							</>
						)}
					</dl>

					{book.description && (
						<p className={s.description}>{book.description}</p>
					)}
				</div>
			</section>

			{upload.isPending && (
				<section className={s.uploading} aria-live="polite">
					Загружаем PDF…{" "}
					{upload.progress !== null && `${Math.round(upload.progress * 100)}%`}
					<span className={s.bar} aria-hidden="true">
						<span
							className={s.barFill}
							style={{ width: `${(upload.progress ?? 0) * 100}%` }}
						/>
					</span>
				</section>
			)}

			{!book.file && !upload.isPending && (
				<button
					type="button"
					className={`${s.drop} ${dragOver ? s.dropOver : ""}`}
					onClick={() => pdfInput.current?.click()}
					onDragOver={(e) => {
						e.preventDefault();
						setDragOver(true);
					}}
					onDragLeave={() => setDragOver(false)}
					onDrop={(e) => {
						e.preventDefault();
						setDragOver(false);
						const file = e.dataTransfer.files[0];
						if (file) uploadPdf(file);
					}}
				>
					<strong>Загрузить PDF</strong>
					<span>
						Перетащите файл сюда — книгу можно будет читать прямо в Nexus
					</span>
				</button>
			)}

			{marks.data && marks.data.length > 0 && (
				<section className={s.marksCard}>
					<h2 className={s.sectionTitle}>Закладки</h2>
					<ul className={s.marks}>
						{marks.data.map((mark) => (
							<li key={mark.id}>
								<Link
									to={`/library/${book.id}/read?page=${mark.page}`}
									className={s.mark}
								>
									<span className={s.markPage}>стр. {mark.page}</span>
									<span className={s.markLabel}>
										{mark.label || "Без подписи"}
									</span>
								</Link>
							</li>
						))}
					</ul>
				</section>
			)}

			<NoteEditor bookId={book.id} initial={book.note} />

			<input
				ref={pdfInput}
				type="file"
				accept="application/pdf,.pdf"
				hidden
				onChange={(e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (file) uploadPdf(file);
				}}
			/>
			<input
				ref={coverInput}
				type="file"
				accept="image/*"
				hidden
				onChange={(e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (file) setCoverFromFile(file);
				}}
			/>

			<ContextMenu.Root
				open={menu !== null}
				anchor={menu}
				onOpenChange={(open) => !open && setMenu(null)}
				label={book.title}
			>
				{book.file ? (
					<>
						<ContextMenu.Item onSelect={() => setConfirm("replace")}>
							Заменить PDF
						</ContextMenu.Item>
						<ContextMenu.Item
							onSelect={() => window.open(bookFileUrl(book.id, true), "_self")}
						>
							Скачать PDF
						</ContextMenu.Item>
					</>
				) : (
					<ContextMenu.Item onSelect={() => pdfInput.current?.click()}>
						Загрузить PDF
					</ContextMenu.Item>
				)}
				<ContextMenu.Item onSelect={() => coverInput.current?.click()}>
					{book.cover ? "Сменить обложку" : "Загрузить обложку"}
				</ContextMenu.Item>
				{book.file && (
					<ContextMenu.Item onSelect={setCoverFromPdf}>
						Обложка из первой страницы
					</ContextMenu.Item>
				)}
				{book.cover && (
					<ContextMenu.Item
						onSelect={() =>
							deleteCover.mutate(book.id, {
								onError: () =>
									toast({
										title: "Не удалось убрать обложку",
										variant: "error",
									}),
							})
						}
					>
						Убрать обложку
					</ContextMenu.Item>
				)}
				{book.file && (
					<ContextMenu.Item danger onSelect={() => setConfirm("pdf")}>
						Удалить PDF
					</ContextMenu.Item>
				)}
				<ContextMenu.Item danger onSelect={() => setConfirm("book")}>
					Удалить книгу
				</ContextMenu.Item>
			</ContextMenu.Root>

			<BookFormDialog
				open={editOpen}
				book={book}
				shelves={shelves.data ?? []}
				isPending={updateBook.isPending}
				serverErrors={editErrors}
				onSubmit={handleEdit}
				onClose={() => setEditOpen(false)}
			/>

			<ConfirmDialog
				open={confirm === "book"}
				title="Удалить книгу?"
				description={`«${book.title}» будет удалена вместе с${
					book.file ? " PDF," : ""
				} заметкой и закладками. Отменить это нельзя.`}
				onConfirm={() => {
					setConfirm(null);
					deleteBook.mutate(book.id, {
						onSuccess: () => {
							toast({ title: "Книга удалена", variant: "success" });
							navigate("/library", { replace: true });
						},
						onError: () =>
							toast({ title: "Не удалось удалить книгу", variant: "error" }),
					});
				}}
				onCancel={() => setConfirm(null)}
			/>
			<ConfirmDialog
				open={confirm === "pdf"}
				title="Удалить PDF?"
				description="Книга останется в библиотеке, но читать её здесь будет нельзя. Прогресс и закладки страниц пропадут."
				onConfirm={() => {
					setConfirm(null);
					deletePdf.mutate(book.id, {
						onError: () =>
							toast({ title: "Не удалось удалить PDF", variant: "error" }),
					});
				}}
				onCancel={() => setConfirm(null)}
			/>
			<ConfirmDialog
				open={confirm === "replace"}
				title="Заменить PDF?"
				description="Прогресс чтения и закладки страниц относятся к старому файлу и будут сброшены."
				confirmLabel="Выбрать файл"
				onConfirm={() => {
					setConfirm(null);
					pdfInput.current?.click();
				}}
				onCancel={() => setConfirm(null)}
			/>
		</>
	);
}

/** Оценка звёздами; нажатие на выбранную звезду снимает оценку. */
function Rating({
	value,
	onChange,
}: {
	value: number | null;
	onChange: (value: number | null) => void;
}) {
	const [hover, setHover] = useState<number | null>(null);
	const shown = hover ?? value ?? 0;
	return (
		<fieldset
			className={s.rating}
			aria-label="Оценка"
			onMouseLeave={() => setHover(null)}
		>
			{[1, 2, 3, 4, 5].map((n) => (
				<button
					key={n}
					type="button"
					className={`${s.star} ${n <= shown ? s.starOn : ""}`}
					aria-label={`${n} из 5`}
					aria-pressed={value === n}
					onMouseEnter={() => setHover(n)}
					onClick={() => onChange(value === n ? null : n)}
				>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" />
					</svg>
				</button>
			))}
			{value === null && <span className={s.ratingHint}>Без оценки</span>}
		</fieldset>
	);
}

type SaveState = "idle" | "pending" | "saved" | "error";

/**
 * Заметка с автосохранением — конспект, цитаты, мысли. Черновик живёт
 * здесь, а не в кеше запроса: ответ сервера не должен перетирать то, что
 * пользователь успел допечатать за время запроса.
 */
function NoteEditor({ bookId, initial }: { bookId: string; initial: string }) {
	const { updateBook } = useBookMutations();
	const [draft, setDraft] = useState(initial);
	const [saveState, setSaveState] = useState<SaveState>("idle");

	const autosave = useDebouncedCallback((note: string) => {
		setSaveState("pending");
		updateBook.mutate(
			{ id: bookId, dto: { note } },
			{
				onSuccess: () => setSaveState("saved"),
				onError: () => {
					setSaveState("error");
					toast({ title: "Не удалось сохранить заметку", variant: "error" });
				},
			},
		);
	}, NOTE_AUTOSAVE_DELAY);

	// ушли со страницы посреди паузы — дописываем, а не теряем набранное
	const { flush } = autosave;
	useEffect(() => flush, [flush]);

	const tooLong = draft.trim().length > BOOK_NOTE_MAX;

	return (
		<section className={s.noteCard}>
			<div className={s.noteHeader}>
				<span className={s.noteTitle}>Заметка</span>
				<span className={s.saveState} aria-live="polite">
					{tooLong && `Не длиннее ${BOOK_NOTE_MAX} символов`}
					{!tooLong && saveState === "pending" && "Сохраняется…"}
					{!tooLong && saveState === "saved" && "Сохранено"}
					{!tooLong && saveState === "error" && "Не сохранено"}
				</span>
			</div>
			<MarkdownEditor
				value={draft}
				onChange={(next) => {
					setDraft(next);
					if (next.trim().length <= BOOK_NOTE_MAX) autosave.call(next);
					else autosave.cancel();
				}}
				placeholder="Конспект, цитаты, мысли по книге — в Markdown"
				height={320}
			/>
		</section>
	);
}
