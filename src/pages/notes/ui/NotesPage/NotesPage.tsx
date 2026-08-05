import { lazy, Suspense, useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@/shared/ui-kit/overlays";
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

type Note = {
	id: string;
	title: string;
	content: string;
	updatedAt: string;
};

type EditorMode = "edit" | "preview";

const UNTITLED = "Без названия";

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

function createId(): string {
	return crypto.randomUUID();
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

/** Заглушка вместо серверных данных — страница пока только шаблон. */
const MOCK_NOTES: Note[] = [
	{
		id: "mock-1",
		title: "Схема API заметок",
		content: `# Схема API заметок

Черновик контракта для \`nexus-service\`.

## Поля

| Поле        | Тип       | Комментарий                |
| ----------- | --------- | -------------------------- |
| \`id\`        | uuid      | первичный ключ             |
| \`title\`     | string    | до 200 символов            |
| \`content\`   | text      | markdown как есть          |
| \`updatedAt\` | timestamp | обновляется на каждом PATCH |

## Эндпоинты

- \`GET /api/notes\` — список с пагинацией
- \`POST /api/notes\` — создание
- \`PATCH /api/notes/:id\` — частичное обновление
- \`DELETE /api/notes/:id\` — удаление

> Полнотекстовый поиск пока делаем на клиенте, позже — через SQLite FTS5.
`,
		updatedAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
	},
	{
		id: "mock-2",
		title: "Заметки по деплою",
		content: `## Прод

Собрать и поднять стек:

\`\`\`bash
make build-prod
docker compose -f docker-compose-prod.yml up -d
\`\`\`

Проверить, что gateway отвечает:

\`\`\`bash
curl -sf http://localhost/health && echo ok
\`\`\`

- [x] миграции применяются отдельным сервисом
- [ ] добавить healthcheck фронтенду
`,
		updatedAt: new Date(Date.now() - 86_400_000).toISOString(),
	},
	{
		id: "mock-3",
		title: "Идеи",
		content: `Быстрый список того, что стоит попробовать:

1. Горячие клавиши на всех страницах
2. Экспорт заметок в **zip**
3. Шаринг заметки по ссылке
`,
		updatedAt: new Date().toISOString(),
	},
];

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

function NoteGlyph() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M3.5 2.5h6L12.5 5.5v8h-9z" />
			<path d="M9.5 2.5v3h3" />
			<path d="M5.5 8.5h5M5.5 11h3" />
		</svg>
	);
}

export function NotesPage() {
	const [notes, setNotes] = useState<Note[]>(MOCK_NOTES);
	const [activeId, setActiveId] = useState<string | null>(
		MOCK_NOTES[0]?.id ?? null,
	);
	const [query, setQuery] = useState("");
	const [mode, setMode] = useState<EditorMode>("preview");
	const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
	/** На узких экранах список и редактор показываются по очереди. */
	const [isEditorOpen, setIsEditorOpen] = useState(false);

	const contentRef = useRef<HTMLTextAreaElement>(null);

	const sortedNotes = useMemo(
		() => [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
		[notes],
	);

	const visibleNotes = useMemo(() => {
		const trimmedQuery = query.trim().toLowerCase();
		if (!trimmedQuery) return sortedNotes;

		return sortedNotes.filter(
			(note) =>
				note.title.toLowerCase().includes(trimmedQuery) ||
				note.content.toLowerCase().includes(trimmedQuery),
		);
	}, [sortedNotes, query]);

	const activeNote = notes.find((note) => note.id === activeId) ?? null;

	const patchActiveNote = (patch: Partial<Pick<Note, "title" | "content">>) => {
		if (!activeId) return;
		setNotes((prev) =>
			prev.map((note) =>
				note.id === activeId
					? { ...note, ...patch, updatedAt: new Date().toISOString() }
					: note,
			),
		);
	};

	const handleCreateNote = () => {
		const note: Note = {
			id: createId(),
			title: "",
			content: "",
			updatedAt: new Date().toISOString(),
		};

		setNotes((prev) => [note, ...prev]);
		setActiveId(note.id);
		setMode("edit");
		setIsEditorOpen(true);
	};

	const handleSelectNote = (id: string) => {
		setActiveId(id);
		setMode("preview");
		setIsEditorOpen(true);
	};

	const handleConfirmDelete = () => {
		if (!pendingDelete) return;

		const rest = notes.filter((note) => note.id !== pendingDelete.id);
		setNotes(rest);
		if (activeId === pendingDelete.id) {
			setActiveId(rest[0]?.id ?? null);
			setIsEditorOpen(false);
		}
		setPendingDelete(null);
	};

	const handleDownload = (note: Note) => {
		const blob = new Blob([note.content], {
			type: "text/markdown;charset=utf-8",
		});
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = toFileName(note.title || UNTITLED);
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
							{query.trim() ? "Ничего не найдено" : "Заметок пока нет"}
						</div>
					) : (
						visibleNotes.map((note) => {
							const snippet = toSnippet(note.content);

							return (
								<button
									key={note.id}
									type="button"
									className={`${n.noteItem} ${note.id === activeId ? n.noteItemActive : ""}`}
									onClick={() => handleSelectNote(note.id)}
								>
									<span className={n.noteItemHead}>
										<span className={n.noteItemTitle}>
											{note.title.trim() || UNTITLED}
										</span>
										<span className={n.noteItemDate}>
											{formatUpdatedAt(note.updatedAt)}
										</span>
									</span>
									<span className={n.noteItemSnippet}>
										{snippet || "Пустая заметка"}
									</span>
								</button>
							);
						})
					)}
				</div>
			</aside>

			<section className={n.editor}>
				{activeNote === null ? (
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

							<input
								className={n.titleInput}
								type="text"
								placeholder={UNTITLED}
								value={activeNote.title}
								onChange={(e) => patchActiveNote({ title: e.target.value })}
							/>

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

							<button
								type="button"
								className={n.iconBtn}
								onClick={() => handleDownload(activeNote)}
								aria-label="Скачать .md"
								title="Скачать .md"
							>
								<DownloadIcon />
							</button>
							<button
								type="button"
								className={`${n.iconBtn} ${n.iconBtnDanger}`}
								onClick={() => setPendingDelete(activeNote)}
								aria-label="Удалить заметку"
								title="Удалить заметку"
							>
								<TrashIcon />
							</button>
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
									value={activeNote.content}
									onChange={(e) => patchActiveNote({ content: e.target.value })}
									spellCheck={false}
								/>
							) : activeNote.content.trim() ? (
								/* key на Suspense: смена заметки перемонтирует просмотр,
								   что сбрасывает прокрутку к началу без эффекта. */
								<Suspense
									key={activeNote.id}
									fallback={<div className={n.previewFallback}>Загрузка…</div>}
								>
									<NotePreview content={activeNote.content} />
								</Suspense>
							) : (
								<div className={n.previewFallback}>Заметка пока пустая</div>
							)}
						</div>

						<div className={n.editorFooter}>
							<span>Markdown</span>
							<span className={n.footerDot}>·</span>
							<span>{countWords(activeNote.content)} сл.</span>
							<span className={n.footerDot}>·</span>
							<span>{activeNote.content.length} симв.</span>
							<span className={n.footerSpacer} />
							<span>Изменена {formatUpdatedAt(activeNote.updatedAt)}</span>
						</div>
					</>
				)}
			</section>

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
