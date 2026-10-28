import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "@/core/toast";
import {
	BOOK_SORT_LABEL,
	BOOK_STATUS_LABEL,
	BOOK_STATUSES,
	type BookSort,
	type BookStatus,
	type BookSummary,
	BookCover,
	formatAuthors,
	formatBytes,
	readingPercent,
	SHELF_COLOR_VALUE,
	useBookMutations,
	useBooks,
	useLibraryUsage,
	useShelves,
} from "@/entities/library";
import {
	BookFormDialog,
	type BookFormValues,
} from "@/features/library/book-form";
import { ShelvesDialog } from "@/features/library/manage-shelves";
import {
	uploadErrorMessage,
	useUploadBookPdf,
} from "@/features/library/upload-pdf";
import { fieldViolations, useDebouncedCallback } from "@/shared/lib";
import s from "./LibraryPage.module.css";

const SORTS = Object.keys(BOOK_SORT_LABEL) as BookSort[];

const EMPTY_TEXT: Record<BookStatus | "all", string> = {
	all: "В библиотеке пока нет книг.",
	reading: "Сейчас вы ничего не читаете.",
	want: "Список «Хочу прочитать» пуст.",
	done: "Прочитанных книг пока нет.",
	dropped: "Брошенных книг нет.",
};

function isStatus(value: string | null): value is BookStatus {
	return BOOK_STATUSES.includes(value as BookStatus);
}

/**
 * /library — книги обложками. Статус, полка и сортировка живут в адресе:
 * «назад» со страницы книги возвращает в тот же список.
 */
export function LibraryPage() {
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const statusParam = params.get("status");
	const status = isStatus(statusParam) ? statusParam : undefined;
	const shelfId = params.get("shelf") ?? undefined;
	const sortParam = params.get("sort") as BookSort | null;
	const sort = sortParam && SORTS.includes(sortParam) ? sortParam : "updated";
	const q = params.get("q") ?? "";

	const [query, setQuery] = useState(q);
	const books = useBooks({ status, shelfId, q, sort });
	const shelves = useShelves();
	const usage = useLibraryUsage();
	// «Продолжить чтение» — только на общем списке, без фильтров
	const plain = !status && !shelfId && !q;
	const reading = useBooks({ status: "reading", sort: "last_read" });

	const { createBook } = useBookMutations();
	const upload = useUploadBookPdf();
	const [creating, setCreating] = useState(false);
	const [shelvesOpen, setShelvesOpen] = useState(false);
	const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

	function setParam(key: string, value: string | undefined) {
		setParams(
			(prev) => {
				const next = new URLSearchParams(prev);
				if (value) next.set(key, value);
				else next.delete(key);
				return next;
			},
			{ replace: true },
		);
	}

	const search = useDebouncedCallback(
		(value: string) => setParam("q", value.trim() || undefined),
		300,
	);
	// адрес сменился снаружи («назад») — поле поиска за ним
	useEffect(() => setQuery(q), [q]);

	async function submit(values: BookFormValues) {
		setServerErrors({});
		let bookId: string;
		try {
			const book = await createBook.mutateAsync({
				title: values.title,
				authors: values.authors,
				year: values.year,
				url: values.url,
				status: values.status,
				shelfIds: values.shelfIds,
				description: values.description,
			});
			bookId = book.id;
		} catch (err) {
			const fields = fieldViolations(err);
			setServerErrors(fields);
			if (Object.keys(fields).length === 0) {
				toast({ title: "Не удалось добавить книгу", variant: "error" });
			}
			return;
		}

		if (values.file) {
			try {
				await upload.mutateAsync({
					bookId,
					file: values.file,
					makeCover: true,
				});
			} catch (err) {
				// книга уже есть — PDF можно догрузить с её страницы
				toast({
					title: uploadErrorMessage(err),
					description:
						"Книга добавлена без файла — загрузите его на её странице.",
					variant: "error",
				});
			}
		}
		setCreating(false);
		navigate(`/library/${bookId}`);
	}

	const list = books.data ?? [];
	const continueList = (reading.data ?? [])
		.filter((b) => b.file && b.lastReadAt)
		.slice(0, 3);
	const shelfList = shelves.data ?? [];
	const pending = createBook.isPending || upload.isPending;

	return (
		<section className={s.page}>
			<header className={s.header}>
				<div>
					<h1 className={s.title}>Библиотека</h1>
					<p className={s.subtitle}>
						Свои книги: ссылкой на ресурс или файлом PDF — читать прямо здесь.
					</p>
				</div>
				<div className={s.headerActions}>
					<button
						type="button"
						className={s.btn}
						onClick={() => setShelvesOpen(true)}
					>
						Полки
					</button>
					<button
						type="button"
						className={`${s.btn} ${s.btnPrimary}`}
						onClick={() => setCreating(true)}
					>
						+ Добавить книгу
					</button>
				</div>
			</header>

			{plain && continueList.length > 0 && (
				<section className={s.continue} aria-label="Продолжить чтение">
					<h2 className={s.sectionTitle}>Продолжить чтение</h2>
					<ul className={s.continueList}>
						{continueList.map((book) => (
							<ContinueCard key={book.id} book={book} />
						))}
					</ul>
				</section>
			)}

			<div className={s.tabs} role="tablist" aria-label="Статус">
				{[undefined, ...BOOK_STATUSES].map((value) => (
					<button
						key={value ?? "all"}
						type="button"
						role="tab"
						aria-selected={status === value}
						className={`${s.tab} ${status === value ? s.tabActive : ""}`}
						onClick={() => setParam("status", value)}
					>
						{value ? BOOK_STATUS_LABEL[value] : "Все"}
					</button>
				))}
			</div>

			<div className={s.toolbar}>
				<input
					className={s.search}
					type="search"
					value={query}
					placeholder="Название или автор"
					aria-label="Поиск по библиотеке"
					onChange={(e) => {
						setQuery(e.target.value);
						search.call(e.target.value);
					}}
				/>
				<select
					className={s.sort}
					value={sort}
					aria-label="Сортировка"
					onChange={(e) =>
						setParam(
							"sort",
							e.target.value === "updated" ? undefined : e.target.value,
						)
					}
				>
					{SORTS.map((value) => (
						<option key={value} value={value}>
							{BOOK_SORT_LABEL[value]}
						</option>
					))}
				</select>
			</div>

			{shelfList.length > 0 && (
				<fieldset className={s.shelves} aria-label="Полки">
					<button
						type="button"
						aria-pressed={!shelfId}
						className={`${s.chip} ${!shelfId ? s.chipActive : ""}`}
						onClick={() => setParam("shelf", undefined)}
					>
						Все полки
					</button>
					{shelfList.map((shelf) => (
						<button
							key={shelf.id}
							type="button"
							aria-pressed={shelfId === shelf.id}
							className={`${s.chip} ${shelfId === shelf.id ? s.chipActive : ""}`}
							onClick={() =>
								setParam("shelf", shelfId === shelf.id ? undefined : shelf.id)
							}
						>
							<span
								className={s.dot}
								style={{ background: SHELF_COLOR_VALUE[shelf.color] }}
								aria-hidden="true"
							/>
							{shelf.name}
							<span className={s.chipCount}>{shelf.books}</span>
						</button>
					))}
				</fieldset>
			)}

			{books.isPending ? (
				<div className={s.empty}>Загрузка…</div>
			) : books.isError ? (
				<div className={s.empty}>Не удалось загрузить библиотеку</div>
			) : list.length === 0 ? (
				<div className={s.empty}>
					{q || shelfId ? "Ничего не нашлось." : EMPTY_TEXT[status ?? "all"]}
					{!q && !shelfId && (
						<button
							type="button"
							className={s.linkBtn}
							onClick={() => setCreating(true)}
						>
							Добавить книгу
						</button>
					)}
				</div>
			) : (
				<ul className={s.grid}>
					{list.map((book) => (
						<BookCard key={book.id} book={book} />
					))}
				</ul>
			)}

			{usage.data && usage.data.used > 0 && (
				<p className={s.usage}>
					Файлы книг: {formatBytes(usage.data.used)} из{" "}
					{formatBytes(usage.data.limit)}
				</p>
			)}

			<BookFormDialog
				open={creating}
				book={null}
				shelves={shelfList}
				isPending={pending}
				pendingLabel={
					upload.progress !== null
						? `Загружаем PDF… ${Math.round(upload.progress * 100)}%`
						: undefined
				}
				serverErrors={serverErrors}
				onSubmit={submit}
				onClose={() => {
					setCreating(false);
					setServerErrors({});
				}}
			/>

			<ShelvesDialog open={shelvesOpen} onClose={() => setShelvesOpen(false)} />
		</section>
	);
}

function BookCard({ book }: { book: BookSummary }) {
	const percent = readingPercent(book);
	return (
		<li className={s.card}>
			<Link to={`/library/${book.id}`} className={s.cardLink}>
				<BookCover book={book} className={s.cover} />
				<span className={s.cardTitle}>{book.title}</span>
				{book.authors.length > 0 && (
					<span className={s.cardAuthors}>{formatAuthors(book.authors)}</span>
				)}
				<span className={s.cardMeta}>
					{book.status === "reading" && percent !== null ? (
						<span className={s.progress} title={`Прочитано ${percent}%`}>
							<span className={s.bar} aria-hidden="true">
								<span className={s.barFill} style={{ width: `${percent}%` }} />
							</span>
							{percent}%
						</span>
					) : (
						<span className={`${s.status} ${s[`status_${book.status}`]}`}>
							{BOOK_STATUS_LABEL[book.status]}
						</span>
					)}
					{book.file && <span className={s.badge}>PDF</span>}
					{!book.file && book.url && <span className={s.badge}>Ссылка</span>}
				</span>
			</Link>
		</li>
	);
}

function ContinueCard({ book }: { book: BookSummary }) {
	const percent = readingPercent(book) ?? 0;
	return (
		<li>
			<Link to={`/library/${book.id}/read`} className={s.continueCard}>
				<BookCover book={book} className={s.continueCover} />
				<span className={s.continueBody}>
					<span className={s.continueTitle}>{book.title}</span>
					{book.authors.length > 0 && (
						<span className={s.cardAuthors}>{formatAuthors(book.authors)}</span>
					)}
					<span className={s.progress}>
						<span className={s.bar} aria-hidden="true">
							<span className={s.barFill} style={{ width: `${percent}%` }} />
						</span>
						стр. {book.currentPage} из {book.pageCount}
					</span>
				</span>
			</Link>
		</li>
	);
}
