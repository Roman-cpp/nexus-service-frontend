import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { type Note, useNoteStore } from "@/entities/note";
import { RenameNoteDialog } from "@/features/note/rename-note";
import { ShareNoteDialog } from "@/features/note/share-note";
import { useDebouncedCallback } from "@/shared/lib";
import type { ContextMenuAnchor } from "@/shared/ui-kit/overlays";
import {
	anchorFromElement,
	anchorFromPointer,
	ConfirmDialog,
	ContextMenu,
} from "@/shared/ui-kit/overlays";
import n from "./NotesPage.module.css";

/**
 * Просмотрщик тянет за собой react-markdown и Shiki, поэтому грузится отдельным
 * чанком — пока пользователь не переключился на вкладку «Просмотр».
 */
const NotePreview = lazy(() =>
	import("../NotePreview").then((module) => ({
		default: module.NotePreview,
	})),
);

type EditorMode = "edit" | "preview";

/** Правка редактора до отправки на сервер. */
interface NoteDraft {
	id: string;
	title: string;
	content: string;
}

const UNTITLED = "Без названия";

/** Пауза автосейва: правка уходит на сервер, когда пользователь перестал печатать. */
const AUTOSAVE_DELAY = 700;

const dayFormatter = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "short",
});

const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
	hour: "2-digit",
	minute: "2-digit",
});

/** Сегодняшние заметки показываем временем, остальные — датой. */
function formatUpdatedAt(iso: string): string {
	const date = new Date(iso);
	const isToday = new Date().toDateString() === date.toDateString();
	return isToday ? timeFormatter.format(date) : dayFormatter.format(date);
}

/** Грубо очищает markdown, чтобы получить строку-превью для списка. */
function toSnippet(content: string): string {
	return content
		.replace(/```[\s\S]*?```/g, " ")
		.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/^#{1,6}\s+/gm, "")
		.replace(/[*_`>~|-]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function countWords(content: string): number {
	const trimmed = content.trim();
	return trimmed ? trimmed.split(/\s+/).length : 0;
}

/** Имя файла для выгрузки: заголовок в kebab-case без спецсимволов. */
function toFileName(title: string): string {
	const slug = title
		.trim()
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, "-")
		.replace(/^-+|-+$/g, "");
	return `${slug || "note"}.md`;
}

function SearchIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="7" cy="7" r="4.5" />
			<path d="M10.5 10.5L14 14" />
		</svg>
	);
}

function TrashIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M3 4.5h10" />
			<path d="M6.3 4.5V3a1 1 0 011-1h1.4a1 1 0 011 1v1.5" />
			<path d="M4.5 4.5l.5 8.5a1 1 0 001 1h4a1 1 0 001-1l.5-8.5" />
			<path d="M6.7 7.3v4M9.3 7.3v4" />
		</svg>
	);
}

function DownloadIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M8 10.5V3M4.5 7L8 10.5 11.5 7M3 13h10" />
		</svg>
	);
}

function BackIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M10 3L5 8l5 5" />
		</svg>
	);
}

function ShareIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M6.5 9.5a2.5 2.5 0 003.5 0l2-2a2.5 2.5 0 00-3.5-3.5l-.8.8" />
			<path d="M9.5 6.5a2.5 2.5 0 00-3.5 0l-2 2a2.5 2.5 0 003.5 3.5l.8-.8" />
		</svg>
	);
}

function NoteGlyph() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M3.5 2.5h6L12.5 5.5v8h-9z" />
			<path d="M9.5 2.5v3h3" />
			<path d="M5.5 8.5h5M5.5 11h3" />
		</svg>
	);
}

function RenameIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M11.1 2.7a1.6 1.6 0 012.2 2.2l-7 7L3.3 12.7l.8-3z" />
			<path d="M10.2 3.6l2.2 2.2" />
		</svg>
	);
}

function MenuIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="3.5" cy="8" r="1.2" />
			<circle cx="8" cy="8" r="1.2" />
			<circle cx="12.5" cy="8" r="1.2" />
		</svg>
	);
}

/** Открытое меню действий: точка вызова и заметка, к которой оно относится. */
interface MenuState {
	anchor: ContextMenuAnchor;
	id: string;
}

export function NotesPage() {
	const {
		notes,
		isNotesLoading,
		isNotesError,
		createNote,
		updateNote,
		deleteNote,
		shareNote,
		unshareNote,
		isSharingNote,
	} = useNoteStore();

	const [activeId, setActiveId] = useState<string | null>(null);
	const [query, setQuery] = useState("");
	const [mode, setMode] = useState<EditorMode>("preview");
	const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
	const [menu, setMenu] = useState<MenuState | null>(null);
	/*
	 * Меню и окна помнят id, а не саму заметку: у копии, снятой в момент
	 * открытия, после «Поделиться» так и не появилось бы токена ссылки,
	 * а после переименования — нового заголовка.
	 */
	const [shareId, setShareId] = useState<string | null>(null);
	const [renameId, setRenameId] = useState<string | null>(null);
	/* Свой статус, а не isSavingNote: тот поднимается и на автосейве —
	   в том числе на том, которым окно переименования и открывается. */
	const [isRenaming, setIsRenaming] = useState(false);
	/** На узких экранах список и редактор показываются по очереди. */
	const [isEditorOpen, setIsEditorOpen] = useState(false);

	const contentRef = useRef<HTMLTextAreaElement>(null);

	const activeNote = notes.find((note) => note.id === activeId) ?? null;
	const menuNote = notes.find((note) => note.id === menu?.id) ?? null;
	const shareTarget = notes.find((note) => note.id === shareId) ?? null;
	const renameTarget = notes.find((note) => note.id === renameId) ?? null;

	/**
	 * Редактор пишет в локальный черновик, а не в кеш: перерисовывать поле из
	 * ответа автосейва нельзя — каретка прыгала бы в конец текста. С сервера
	 * черновик берётся только при смене активной заметки.
	 */
	const [draft, setDraft] = useState<NoteDraft | null>(null);

	useEffect(() => {
		if (!activeNote) {
			setDraft(null);
			return;
		}

		setDraft((prev) =>
			prev?.id === activeNote.id
				? prev
				: {
						id: activeNote.id,
						title: activeNote.title,
						content: activeNote.content,
					},
		);
	}, [activeNote]);

	/** При первой загрузке открываем самую свежую заметку. */
	useEffect(() => {
		if (activeId === null && notes.length > 0) setActiveId(notes[0].id);
	}, [activeId, notes]);

	const autosave = useDebouncedCallback((next: NoteDraft) => {
		// шлём оба поля: за время паузы пользователь мог поправить и заголовок,
		// и текст, а дебаунс запоминает только последний вызов
		updateNote({
			id: next.id,
			dto: { title: next.title, content: next.content },
		});
	}, AUTOSAVE_DELAY);

	// список приходит с сервера отсортированным по времени изменения,
	// поэтому здесь только фильтрация поиском
	const visibleNotes = useMemo(() => {
		const trimmedQuery = query.trim().toLowerCase();
		if (!trimmedQuery) return notes;

		return notes.filter(
			(note) =>
				note.title.toLowerCase().includes(trimmedQuery) ||
				note.content.toLowerCase().includes(trimmedQuery),
		);
	}, [notes, query]);

	const patchActiveNote = (patch: Pick<Note, "content">) => {
		if (!draft) return;

		const next = { ...draft, ...patch };
		setDraft(next);
		autosave.call(next);
	};

	const handleCreateNote = () => {
		autosave.flush();

		createNote(undefined, {
			onSuccess: (note) => {
				setActiveId(note.id);
				setDraft({ id: note.id, title: note.title, content: note.content });
				setMode("edit");
				setIsEditorOpen(true);
			},
		});
	};

	const handleSelectNote = (id: string) => {
		// уходим с заметки — дописываем то, что не успел отправить автосейв
		autosave.flush();

		setActiveId(id);
		setMode("preview");
		setIsEditorOpen(true);
	};

	const handleOpenRename = (id: string) => {
		// отложенная правка везёт заголовок из черновика: уйди она на сервер
		// после переименования, новое имя тут же откатилось бы
		autosave.flush();
		setRenameId(id);
	};

	const handleRename = (title: string) => {
		if (!renameId) return;

		setIsRenaming(true);

		// окно закрывается только после успеха: иначе при ошибке набранное имя
		// было бы уже не вернуть
		updateNote(
			{ id: renameId, dto: { title } },
			{
				onSuccess: (saved) => {
					// черновик держит заголовок для автосейва: без синхронизации
					// следующая правка текста вернула бы прежнее имя
					setDraft((prev) =>
						prev?.id === saved.id ? { ...prev, title: saved.title } : prev,
					);
					setRenameId(null);
				},
				onSettled: () => setIsRenaming(false),
			},
		);
	};

	const handleOpenShare = (id: string) => {
		// получатель откроет ссылку раньше, чем доедет отложенная правка,
		// поэтому дописываем её прямо сейчас
		autosave.flush();
		setShareId(id);
	};

	const handleConfirmDelete = () => {
		if (!pendingDelete) return;

		// отложенный автосейв удаляемой заметки уже не нужен
		if (pendingDelete.id === draft?.id) autosave.cancel();

		deleteNote(pendingDelete.id);

		if (activeId === pendingDelete.id) {
			const rest = notes.filter((note) => note.id !== pendingDelete.id);
			setActiveId(rest[0]?.id ?? null);
			setIsEditorOpen(false);
		}
		// окна, открытые на удалённой заметке, больше не на что наводить
		if (shareId === pendingDelete.id) setShareId(null);
		if (renameId === pendingDelete.id) setRenameId(null);
		setPendingDelete(null);
	};

	const handleDownload = (note: Note) => {
		// у открытой заметки берём черновик: он свежее списка ровно на паузу,
		// которую автосейв ещё не успел отработать
		const source = draft?.id === note.id ? draft : note;

		const blob = new Blob([source.content], {
			type: "text/markdown;charset=utf-8",
		});
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = toFileName(source.title || UNTITLED);
		link.click();
		URL.revokeObjectURL(url);
	};

	/** Оборачивает выделение парными маркерами (`**`, `*`, `` ` ``). */
	const wrapSelection = (marker: string, placeholder: string) => {
		const el = contentRef.current;
		if (!el) return;

		const { selectionStart, selectionEnd, value } = el;
		const selected = value.slice(selectionStart, selectionEnd) || placeholder;
		const next =
			value.slice(0, selectionStart) +
			marker +
			selected +
			marker +
			value.slice(selectionEnd);

		patchActiveNote({ content: next });
		requestAnimationFrame(() => {
			el.focus();
			el.setSelectionRange(
				selectionStart + marker.length,
				selectionStart + marker.length + selected.length,
			);
		});
	};

	/** Дописывает маркер в начало строки — для заголовков, списков и цитат. */
	const prefixLine = (prefix: string) => {
		const el = contentRef.current;
		if (!el) return;

		const { selectionStart, value } = el;
		const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
		const next = value.slice(0, lineStart) + prefix + value.slice(lineStart);

		patchActiveNote({ content: next });
		requestAnimationFrame(() => {
			el.focus();
			const caret = selectionStart + prefix.length;
			el.setSelectionRange(caret, caret);
		});
	};

	const insertLink = () => {
		const el = contentRef.current;
		if (!el) return;

		const { selectionStart, selectionEnd, value } = el;
		const selected = value.slice(selectionStart, selectionEnd) || "ссылка";
		const snippet = `[${selected}](https://)`;
		const next =
			value.slice(0, selectionStart) + snippet + value.slice(selectionEnd);

		patchActiveNote({ content: next });
		requestAnimationFrame(() => {
			el.focus();
			const urlStart = selectionStart + selected.length + 3;
			el.setSelectionRange(urlStart, urlStart + 8);
		});
	};

	return (
		<div className={`${n.page} ${isEditorOpen ? n.pageEditorOpen : ""}`}>
			<aside className={n.list}>
				<div className={n.listHeader}>
					<span className={n.listTitle}>Заметки</span>
					<button
						type="button"
						className={n.newNoteBtn}
						onClick={handleCreateNote}
					>
						+ Новая
					</button>
				</div>

				<div className={n.searchRow}>
					<span className={n.searchIcon}>
						<SearchIcon />
					</span>
					<input
						className={n.searchInput}
						type="search"
						placeholder="Поиск по заметкам"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
				</div>

				<div className={n.listBody}>
					{visibleNotes.length === 0 ? (
						<div className={n.listEmpty}>
							{isNotesLoading && "Загрузка…"}
							{isNotesError && "Не удалось загрузить заметки"}
							{!isNotesLoading &&
								!isNotesError &&
								(query.trim() ? "Ничего не найдено" : "Заметок пока нет")}
						</div>
					) : (
						visibleNotes.map((note) => {
							const snippet = toSnippet(note.content);

							return (
								<div
									key={note.id}
									className={`${n.noteItem} ${note.id === activeId ? n.noteItemActive : ""}`}
								>
									{/* правый клик по строке открывает то же меню, что и кнопка «⋯».
									    Висит на кнопке, а не на строке: у div нет роли, с которой
									    обработчик события был бы доступен с клавиатуры. */}
									<button
										type="button"
										className={n.noteItemOpen}
										onClick={() => handleSelectNote(note.id)}
										onContextMenu={(e) => {
											e.preventDefault();
											setMenu({ anchor: anchorFromPointer(e), id: note.id });
										}}
									>
										<span className={n.noteItemHead}>
											<span className={n.noteItemTitle}>
												{note.title.trim() || UNTITLED}
											</span>
											{/* расшаренные видно, не открывая заметку.
											    role="img": голый span не принимает aria-label,
											    а метка нужна — иначе состояние заметки видно
											    только зрячим */}
											{note.shareToken && (
												<span
													className={n.noteItemShared}
													role="img"
													title="Доступна по ссылке"
													aria-label="Доступна по ссылке"
												>
													<ShareIcon />
												</span>
											)}
											<span className={n.noteItemDate}>
												{formatUpdatedAt(note.updatedAt)}
											</span>
										</span>
										<span className={n.noteItemSnippet}>
											{snippet || "Пустая заметка"}
										</span>
									</button>

									{/* кнопка дублирует правый клик: на тач-устройствах его нет,
									    а с клавиатуры до меню иначе не добраться */}
									<button
										type="button"
										className={n.menuBtn}
										aria-label={`Действия с заметкой «${note.title.trim() || UNTITLED}»`}
										title="Действия"
										onClick={(e) =>
											setMenu({
												anchor: anchorFromElement(e.currentTarget),
												id: note.id,
											})
										}
									>
										<MenuIcon />
									</button>
								</div>
							);
						})
					)}
				</div>
			</aside>

			<section className={n.editor}>
				{activeNote === null || draft === null ? (
					<div className={n.emptyState}>
						<span className={n.emptyIcon}>
							<NoteGlyph />
						</span>
						Выберите заметку слева или создайте новую
					</div>
				) : (
					<>
						<div className={n.editorHeader}>
							<button
								type="button"
								className={n.backBtn}
								onClick={() => setIsEditorOpen(false)}
								aria-label="К списку заметок"
							>
								<BackIcon />
							</button>

							<h2 className={n.title}>{draft.title.trim() || UNTITLED}</h2>

							<div className={n.modeSwitch}>
								<button
									type="button"
									className={`${n.modeBtn} ${mode === "edit" ? n.modeBtnActive : ""}`}
									onClick={() => setMode("edit")}
								>
									Редактор
								</button>
								<button
									type="button"
									className={`${n.modeBtn} ${mode === "preview" ? n.modeBtnActive : ""}`}
									onClick={() => setMode("preview")}
								>
									Просмотр
								</button>
							</div>
						</div>

						{mode === "edit" && (
							<div className={n.toolbar}>
								<button
									type="button"
									className={n.toolBtn}
									onClick={() => prefixLine("## ")}
									title="Заголовок"
								>
									H2
								</button>
								<button
									type="button"
									className={`${n.toolBtn} ${n.toolBtnBold}`}
									onClick={() => wrapSelection("**", "жирный")}
									title="Жирный"
								>
									B
								</button>
								<button
									type="button"
									className={`${n.toolBtn} ${n.toolBtnItalic}`}
									onClick={() => wrapSelection("*", "курсив")}
									title="Курсив"
								>
									I
								</button>
								<button
									type="button"
									className={`${n.toolBtn} ${n.toolBtnMono}`}
									onClick={() => wrapSelection("`", "код")}
									title="Код"
								>
									{"</>"}
								</button>
								<button
									type="button"
									className={n.toolBtn}
									onClick={() => prefixLine("- ")}
									title="Список"
								>
									• Список
								</button>
								<button
									type="button"
									className={n.toolBtn}
									onClick={() => prefixLine("> ")}
									title="Цитата"
								>
									&gt; Цитата
								</button>
								<button
									type="button"
									className={n.toolBtn}
									onClick={insertLink}
									title="Ссылка"
								>
									Ссылка
								</button>
							</div>
						)}

						<div className={n.editorBody}>
							{mode === "edit" ? (
								<textarea
									ref={contentRef}
									className={n.contentInput}
									placeholder="# Заголовок&#10;&#10;Текст заметки в формате Markdown…"
									value={draft.content}
									onChange={(e) => patchActiveNote({ content: e.target.value })}
									spellCheck={false}
								/>
							) : draft.content.trim() ? (
								/* key на Suspense: смена заметки перемонтирует просмотр,
								   что сбрасывает прокрутку к началу без эффекта. */
								<Suspense
									key={draft.id}
									fallback={<div className={n.previewFallback}>Загрузка…</div>}
								>
									<NotePreview content={draft.content} />
								</Suspense>
							) : (
								<div className={n.previewFallback}>Заметка пока пустая</div>
							)}
						</div>

						<div className={n.editorFooter}>
							<span>Markdown</span>
							<span className={n.footerDot}>·</span>
							<span>{countWords(draft.content)} сл.</span>
							<span className={n.footerDot}>·</span>
							<span>{draft.content.length} симв.</span>
							<span className={n.footerSpacer} />
							<span>Изменена {formatUpdatedAt(activeNote.updatedAt)}</span>
						</div>
					</>
				)}
			</section>

			<ContextMenu.Root
				open={menu !== null}
				anchor={menu?.anchor ?? null}
				onOpenChange={() => setMenu(null)}
				label={menuNote?.title.trim() || UNTITLED}
			>
				{menuNote && (
					<>
						<ContextMenu.Item
							icon={<RenameIcon />}
							onSelect={() => handleOpenRename(menuNote.id)}
						>
							Переименовать
						</ContextMenu.Item>
						<ContextMenu.Item
							icon={<ShareIcon />}
							onSelect={() => handleOpenShare(menuNote.id)}
						>
							{menuNote.shareToken ? "Ссылка на заметку" : "Поделиться"}
						</ContextMenu.Item>
						<ContextMenu.Item
							icon={<DownloadIcon />}
							onSelect={() => handleDownload(menuNote)}
						>
							Скачать .md
						</ContextMenu.Item>
						<ContextMenu.Item
							icon={<TrashIcon />}
							danger
							onSelect={() => setPendingDelete(menuNote)}
						>
							Удалить
						</ContextMenu.Item>
					</>
				)}
			</ContextMenu.Root>

			<RenameNoteDialog
				note={renameTarget}
				isPending={isRenaming}
				onSubmit={handleRename}
				onClose={() => setRenameId(null)}
			/>

			<ShareNoteDialog
				open={shareTarget !== null}
				shareToken={shareTarget?.shareToken ?? null}
				isSharing={isSharingNote}
				onShare={() => shareTarget && shareNote(shareTarget.id)}
				onUnshare={() => shareTarget && unshareNote(shareTarget.id)}
				onClose={() => setShareId(null)}
			/>

			<ConfirmDialog
				open={pendingDelete !== null}
				title="Удалить заметку?"
				description={
					pendingDelete
						? `«${pendingDelete.title.trim() || UNTITLED}» будет удалена безвозвратно.`
						: undefined
				}
				onConfirm={handleConfirmDelete}
				onCancel={() => setPendingDelete(null)}
			/>
		</div>
	);
}
