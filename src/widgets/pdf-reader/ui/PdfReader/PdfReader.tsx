import type { PDFDocumentProxy } from "pdfjs-dist";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { Link } from "react-router";
import { loadPdfjs } from "@/shared/lib";
import { openBookPdf } from "../../lib/openBookPdf";
import { PAGE_GAP, type PageSize, pageAt, pageTops } from "../../lib/layout";
import { type OutlineItem, readOutline } from "../../lib/outline";
import { loadDarkPages, saveDarkPages } from "../../model/readerPrefs";
import { PdfPage } from "../PdfPage";
import { ReaderSidebar, type SidebarTab } from "../ReaderSidebar";
import s from "./PdfReader.module.css";

/** Шаги масштаба кнопками «−» и «+». */
const ZOOM_STEPS = [0.5, 0.67, 0.8, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.5, 3];
/** «По ширине» на большом экране: строка шире ~900 px читается плохо. */
const FIT_MAX_WIDTH = 900;
/** Поля ленты по бокам, px. */
const SIDE = 12;

type Zoom = "fit" | number;

interface Props {
	bookId: string;
	title: string;
	/** Размер PDF из карточки книги: транспорту не нужен лишний HEAD. */
	fileSize: number;
	/** Где открыть книгу; null — с начала. */
	initialPage: number | null;
	/** Адрес «назад» — страница книги. */
	backTo: string;
	downloadUrl: string;
	/** Текущая страница сменилась (с единицы) — для сохранения прогресса. */
	onPageChange: (page: number) => void;
}

/**
 * Читалка PDF: лента страниц с прокруткой, масштаб, переход на страницу,
 * оглавление, закладки и тёмные страницы. Документ грузится кусками по
 * мере чтения, а рисуются только страницы рядом с экраном.
 */
export function PdfReader({
	bookId,
	title,
	fileSize,
	initialPage,
	backTo,
	downloadUrl,
	onPageChange,
}: Props) {
	const scrollRef = useRef<HTMLDivElement>(null);
	const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
	const [loadError, setLoadError] = useState<string | null>(null);
	// кусок файла не пришёл уже после открытия: читать дальше можно, но
	// часть страниц останется пустой — предлагаем переоткрыть
	const [chunkError, setChunkError] = useState(false);
	const [attempt, setAttempt] = useState(0);
	const [sizes, setSizes] = useState<PageSize[]>([]);
	const [outline, setOutline] = useState<OutlineItem[]>([]);
	const [width, setWidth] = useState(0);
	const [viewport, setViewport] = useState({ top: 0, height: 0 });
	const [currentPage, setCurrentPage] = useState(initialPage ?? 1);
	const [zoom, setZoom] = useState<Zoom>("fit");
	const [dark, setDark] = useState(loadDarkPages);
	const [sidebar, setSidebar] = useState<SidebarTab | null>(null);

	// с какой страницы открыть: при переоткрытии после ошибки — с текущей
	const startPage = useRef(initialPage ?? 1);
	const positioned = useRef(false);
	// где читатель сейчас — чтобы смена масштаба не уводила с места
	const anchor = useRef({ index: 0, frac: 0 });

	// ── Открытие документа ─────────────────────────────────────────────────
	// biome-ignore lint/correctness/useExhaustiveDependencies: attempt — «Попробовать ещё раз» переоткрывает документ
	useEffect(() => {
		let cancelled = false;
		let destroy: (() => void) | null = null;
		positioned.current = false;
		setDoc(null);
		setLoadError(null);
		setChunkError(false);

		(async () => {
			const task = await openBookPdf(bookId, fileSize, () => {
				if (!cancelled) setChunkError(true);
			});
			destroy = () => void task.destroy();
			if (cancelled) {
				destroy();
				return;
			}
			const pdf = await task.promise;
			const first = (await pdf.getPage(1)).getViewport({ scale: 1 });
			if (cancelled) return;
			const base = { width: first.width, height: first.height };
			// все страницы — как первая, пока не нарисованы: у книг они почти
			// всегда одинаковые, а несовпавшая поправит место сама
			setSizes(Array.from({ length: pdf.numPages }, () => base));
			setDoc(pdf);
			readOutline(pdf).then((items) => !cancelled && setOutline(items));
		})().catch(async (err) => {
			if (cancelled) return;
			const { pdfjs } = await loadPdfjs();
			setLoadError(
				err instanceof pdfjs.PasswordException
					? "PDF защищён паролем — скачайте его и откройте в другой программе."
					: err instanceof pdfjs.InvalidPDFException
						? "Файл повреждён или это не PDF."
						: "Не удалось открыть книгу. Проверьте сеть и попробуйте ещё раз.",
			);
		});

		return () => {
			cancelled = true;
			destroy?.();
		};
	}, [bookId, fileSize, attempt]);

	// ── Размеры и раскладка ────────────────────────────────────────────────
	useEffect(() => {
		const el = scrollRef.current;
		if (!el) return;
		const observer = new ResizeObserver(() => {
			setWidth(el.clientWidth);
			setViewport({ top: el.scrollTop, height: el.clientHeight });
		});
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	const baseWidth = sizes[0]?.width ?? 1;
	const fitScale = Math.max(
		0.25,
		(Math.min(width, FIT_MAX_WIDTH) - SIDE * 2) / baseWidth,
	);
	const scale = zoom === "fit" ? fitScale : zoom;

	const tops = useMemo(() => pageTops(sizes, scale), [sizes, scale]);
	const last = sizes.length - 1;
	const totalHeight =
		last >= 0
			? tops[last] + Math.round(sizes[last].height * scale) + PAGE_GAP
			: 0;
	const maxPageWidth = useMemo(
		() => Math.max(0, ...sizes.map((p) => Math.round(p.width * scale))),
		[sizes, scale],
	);
	const innerWidth = Math.max(width, maxPageWidth + SIDE * 2);

	const onSize = useCallback((page: number, size: PageSize) => {
		setSizes((prev) => {
			const next = prev.slice();
			next[page - 1] = size;
			return next;
		});
	}, []);

	// ── Прокрутка ──────────────────────────────────────────────────────────
	const measure = useCallback(() => {
		const el = scrollRef.current;
		if (!el || tops.length === 0) return;
		const top = el.scrollTop;
		const height = el.clientHeight;
		setViewport({ top, height });

		const index = pageAt(tops, top + PAGE_GAP);
		const pageHeight = Math.max(1, Math.round(sizes[index].height * scale));
		anchor.current = { index, frac: (top - tops[index]) / pageHeight };

		const atEnd = top + height >= el.scrollHeight - 2;
		setCurrentPage(atEnd ? tops.length : pageAt(tops, top + height * 0.3) + 1);
	}, [tops, sizes, scale]);

	const frame = useRef(0);
	const onScroll = useCallback(() => {
		cancelAnimationFrame(frame.current);
		frame.current = requestAnimationFrame(measure);
	}, [measure]);
	useEffect(() => () => cancelAnimationFrame(frame.current), []);

	const goTo = useCallback(
		(page: number) => {
			const el = scrollRef.current;
			if (!el || tops.length === 0) return;
			const index = Math.min(Math.max(page, 1), tops.length) - 1;
			el.scrollTop = tops[index] - PAGE_GAP;
			if (window.matchMedia("(max-width: 760px)").matches) setSidebar(null);
		},
		[tops],
	);

	// первая раскладка — сразу на сохранённой странице
	useLayoutEffect(() => {
		if (positioned.current || !doc || width === 0 || tops.length === 0) return;
		positioned.current = true;
		goTo(startPage.current);
		measure();
	}, [doc, width, tops, goTo, measure]);

	// смена масштаба — та же строка остаётся на месте
	// biome-ignore lint/correctness/useExhaustiveDependencies: только на смену масштаба
	useLayoutEffect(() => {
		const el = scrollRef.current;
		if (!el || !positioned.current || tops.length === 0) return;
		const { index, frac } = anchor.current;
		el.scrollTop = tops[index] + frac * Math.round(sizes[index].height * scale);
		measure();
	}, [scale]);

	useEffect(() => {
		if (doc && positioned.current) {
			startPage.current = currentPage;
			onPageChange(currentPage);
		}
	}, [doc, currentPage, onPageChange]);

	// ── Клавиатура ─────────────────────────────────────────────────────────
	const zoomBy = useCallback(
		(dir: 1 | -1) => {
			const next =
				dir > 0
					? ZOOM_STEPS.find((z) => z > scale + 0.01)
					: [...ZOOM_STEPS].reverse().find((z) => z < scale - 0.01);
			if (next) setZoom(next);
		},
		[scale],
	);

	useEffect(() => {
		function onKey(e: KeyboardEvent) {
			const target = e.target as HTMLElement | null;
			if (target?.closest("input, textarea, [contenteditable]")) return;
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			if (e.key === "ArrowRight") goTo(currentPage + 1);
			else if (e.key === "ArrowLeft") goTo(currentPage - 1);
			else if (e.key === "+" || e.key === "=") zoomBy(1);
			else if (e.key === "-") zoomBy(-1);
			else return;
			e.preventDefault();
		}
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [currentPage, goTo, zoomBy]);

	// ── Видимые страницы ───────────────────────────────────────────────────
	const visible: number[] = [];
	if (doc && tops.length > 0 && viewport.height > 0) {
		// экран выше и ниже — запас, чтобы при прокрутке страница уже была
		const from = pageAt(tops, viewport.top - viewport.height);
		const to = pageAt(tops, viewport.top + viewport.height * 2);
		for (let i = from; i <= to; i++) visible.push(i);
	}

	const pageCount = sizes.length;

	return (
		<div className={s.reader}>
			<header className={s.toolbar}>
				<Link to={backTo} className={s.iconBtn} aria-label="К книге">
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M10 3.5L5.5 8l4.5 4.5" />
					</svg>
				</Link>
				<span className={s.title} title={title}>
					{title}
				</span>

				{doc && (
					<PageInput
						page={currentPage}
						count={pageCount}
						onGo={(page) => goTo(page)}
					/>
				)}

				<div className={s.group}>
					<button
						type="button"
						className={s.iconBtn}
						onClick={() => zoomBy(-1)}
						aria-label="Уменьшить"
						disabled={!doc}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M3.5 8h9" />
						</svg>
					</button>
					<button
						type="button"
						className={`${s.zoomBtn} ${zoom === "fit" ? s.on : ""}`}
						onClick={() => setZoom("fit")}
						title="По ширине"
						disabled={!doc}
					>
						{doc ? `${Math.round(scale * 100)}%` : "—"}
					</button>
					<button
						type="button"
						className={s.iconBtn}
						onClick={() => zoomBy(1)}
						aria-label="Увеличить"
						disabled={!doc}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M3.5 8h9M8 3.5v9" />
						</svg>
					</button>
				</div>

				<div className={s.group}>
					<button
						type="button"
						className={`${s.iconBtn} ${dark ? s.on : ""}`}
						aria-pressed={dark}
						aria-label="Тёмные страницы"
						title="Тёмные страницы"
						onClick={() => {
							saveDarkPages(!dark);
							setDark(!dark);
						}}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M13 9.5A5.5 5.5 0 016.5 3a5.5 5.5 0 106.5 6.5z" />
						</svg>
					</button>
					<button
						type="button"
						className={`${s.iconBtn} ${sidebar ? s.on : ""}`}
						aria-pressed={sidebar !== null}
						aria-label="Оглавление и закладки"
						title="Оглавление и закладки"
						onClick={() =>
							setSidebar(
								sidebar ? null : outline.length > 0 ? "outline" : "marks",
							)
						}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.5M2.5 8h.5M2.5 12h.5" />
						</svg>
					</button>
					{/* biome-ignore lint/a11y/useAnchorContent: имя ссылки — aria-label, внутри только иконка */}
					<a
						href={downloadUrl}
						className={`${s.iconBtn} ${s.hideNarrow}`}
						aria-label="Скачать PDF"
						title="Скачать PDF"
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M8 2.5v8M4.5 7L8 10.5 11.5 7M3 13.5h10" />
						</svg>
					</a>
				</div>
			</header>

			{chunkError && doc && (
				<div className={s.banner} role="alert">
					Часть книги не загрузилась — проверьте сеть.
					<button
						type="button"
						className={s.bannerBtn}
						onClick={() => setAttempt((n) => n + 1)}
					>
						Обновить
					</button>
				</div>
			)}

			<div className={s.body}>
				<div
					ref={scrollRef}
					className={`${s.scroll} ${dark ? s.scrollDark : ""}`}
					onScroll={onScroll}
				>
					{loadError ? (
						<div className={s.state}>
							<p>{loadError}</p>
							<button
								type="button"
								className={s.bannerBtn}
								onClick={() => setAttempt((n) => n + 1)}
							>
								Попробовать ещё раз
							</button>
						</div>
					) : !doc ? (
						<div className={s.state}>Открываем книгу…</div>
					) : (
						<div
							className={s.strip}
							style={{ height: totalHeight, width: innerWidth }}
						>
							{visible.map((i) => {
								const w = Math.round(sizes[i].width * scale);
								return (
									<div
										key={i}
										className={s.slot}
										style={{ top: tops[i], left: (innerWidth - w) / 2 }}
									>
										<PdfPage
											doc={doc}
											page={i + 1}
											scale={scale}
											size={sizes[i]}
											dark={dark}
											onSize={onSize}
										/>
									</div>
								);
							})}
						</div>
					)}
				</div>

				{sidebar && (
					<ReaderSidebar
						bookId={bookId}
						tab={sidebar}
						onTab={setSidebar}
						outline={outline}
						currentPage={currentPage}
						onGo={goTo}
						onClose={() => setSidebar(null)}
					/>
				)}
			</div>
		</div>
	);
}

/** «[ 12 ] / 340»: номер правится вручную, Enter — перейти. */
function PageInput({
	page,
	count,
	onGo,
}: {
	page: number;
	count: number;
	onGo: (page: number) => void;
}) {
	const [draft, setDraft] = useState<string | null>(null);
	// Escape: blur после него не должен переходить на набранную страницу
	const cancelled = useRef(false);

	function commit() {
		if (cancelled.current) {
			cancelled.current = false;
			setDraft(null);
			return;
		}
		if (draft === null) return;
		const n = Number.parseInt(draft, 10);
		if (Number.isFinite(n)) onGo(n);
		setDraft(null);
	}

	return (
		<label className={s.pageInput}>
			<input
				value={draft ?? String(page)}
				inputMode="numeric"
				aria-label="Номер страницы"
				onFocus={(e) => {
					setDraft(String(page));
					e.target.select();
				}}
				onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
				onBlur={commit}
				onKeyDown={(e) => {
					if (e.key === "Enter") e.currentTarget.blur();
					if (e.key === "Escape") {
						cancelled.current = true;
						e.currentTarget.blur();
					}
				}}
				style={{ width: `${String(count).length + 1}ch` }}
			/>
			<span className={s.pageCount}>/ {count}</span>
		</label>
	);
}
