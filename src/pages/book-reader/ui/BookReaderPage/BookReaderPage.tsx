import { isAxiosError } from "axios";
import { useCallback, useEffect, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import {
	type Book,
	bookFileUrl,
	saveProgressOnLeave,
	useBook,
	useSaveProgress,
} from "@/entities/library";
import { useDebouncedCallback } from "@/shared/lib";
import { PdfReader } from "@/widgets/pdf-reader";
import s from "./BookReaderPage.module.css";

/** Сколько ждать после перелистывания, прежде чем сохранить страницу. */
const PROGRESS_DELAY = 1500;

/**
 * /library/:id/read — читалка во весь экран, без меню разделов.
 * ?page=N — открыть на странице N (из закладки); иначе — где остановился.
 */
export function BookReaderPage() {
	const { id = "" } = useParams();
	const book = useBook(id);

	if (book.data?.file) {
		// key: другая книга — новая читалка с нуля
		return <Reader key={book.data.id} book={book.data} />;
	}

	return (
		<div className={s.state}>
			{book.isPending ? (
				"Загрузка…"
			) : (
				<>
					<p>
						{book.isError
							? isAxiosError(book.error) && book.error.response?.status === 404
								? "Книга не найдена — возможно, её удалили."
								: "Не удалось загрузить книгу."
							: "У этой книги нет PDF — читать здесь нечего."}
					</p>
					<Link
						to={book.data ? `/library/${id}` : "/library"}
						className={s.link}
					>
						{book.data ? "К книге" : "В библиотеку"}
					</Link>
				</>
			)}
		</div>
	);
}

function Reader({ book }: { book: Book }) {
	const [params] = useSearchParams();
	const pageParam = Number.parseInt(params.get("page") ?? "", 10);
	const initialPage = Number.isFinite(pageParam) ? pageParam : book.currentPage;

	const saveProgress = useSaveProgress(book.id);
	// последняя страница, которую сервер уже знает; книга из «Хочу
	// прочитать» сохраняется и без перелистывания — открытие уже начало чтения
	const saved = useRef(book.status === "want" ? null : book.currentPage);
	const latest = useRef<number | null>(null);

	const save = useDebouncedCallback((page: number) => {
		if (page === saved.current) return;
		saved.current = page;
		saveProgress.mutate(page, {
			onError: () => {
				// не записалось — попробуем со следующим перелистыванием
				saved.current = null;
			},
		});
	}, PROGRESS_DELAY);

	const onPageChange = useCallback(
		(page: number) => {
			latest.current = page;
			save.call(page);
		},
		[save.call],
	);

	// уход из читалки внутри приложения — сохраняем последнюю страницу сами:
	// отложенный вызов дебаунса к этому моменту уже отменён его же очисткой
	const { mutate } = saveProgress;
	useEffect(
		() => () => {
			const page = latest.current;
			if (page !== null && page !== saved.current) mutate(page);
		},
		[mutate],
	);

	// закрытие вкладки: axios не успеет, fetch с keepalive браузер доотправит
	useEffect(() => {
		function onHide() {
			const page = latest.current;
			if (page !== null && page !== saved.current) {
				save.cancel();
				saved.current = page;
				saveProgressOnLeave(book.id, page);
			}
		}
		window.addEventListener("pagehide", onHide);
		return () => window.removeEventListener("pagehide", onHide);
	}, [book.id, save.cancel]);

	return (
		<PdfReader
			bookId={book.id}
			title={book.title}
			fileSize={book.file?.size ?? 0}
			initialPage={initialPage}
			backTo={`/library/${book.id}`}
			downloadUrl={bookFileUrl(book.id, true)}
			onPageChange={onPageChange}
		/>
	);
}
