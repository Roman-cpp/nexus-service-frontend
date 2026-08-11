import { useMemo, useState } from "react";
import { type Note, useNoteStore } from "@/entities/note";
import { CreateNoteModal } from "@/features/note/create-note";
import { EditNoteModal } from "@/features/note/edit-note";
import { ShareNoteDialog } from "@/features/note/share-note";
import type { ContextMenuAnchor } from "@/shared/ui-kit/overlays";
import {
	anchorFromElement,
	anchorFromPointer,
	ConfirmDialog,
	ContextMenu,
} from "@/shared/ui-kit/overlays";
import n from "./NotesPage.module.css";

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

/** Имя файла для выгрузки: заголовок в kebab-case без спецсимволов. */
function toFileName(title: string): string {
	const slug = title
		.trim()
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, "-")
		.replace(/^-+|-+$/g, "");
	return `${slug || "note"}.md`;
}

function downloadNote(note: Pick<Note, "title" | "content">) {
	const blob = new Blob([note.content], {
		type: "text/markdown;charset=utf-8",
	});
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = toFileName(note.title || UNTITLED);
	link.click();
	URL.revokeObjectURL(url);
}

function SearchIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="7" cy="7" r="4.5" />
			<path d="M10.5 10.5L14 14" />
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

const MENU_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<circle cx="3.5" cy="8" r="1.2" />
		<circle cx="8" cy="8" r="1.2" />
		<circle cx="12.5" cy="8" r="1.2" />
	</svg>
);

const LINK_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M6.5 9.5a2.5 2.5 0 003.5 0l2-2a2.5 2.5 0 00-3.5-3.5l-.8.8" />
		<path d="M9.5 6.5a2.5 2.5 0 00-3.5 0l-2 2a2.5 2.5 0 003.5 3.5l.8-.8" />
	</svg>
);

const DOWNLOAD_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M8 10.5V3M4.5 7L8 10.5 11.5 7M3 13h10" />
	</svg>
);

const TRASH_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M3 4.5h10" />
		<path d="M6.3 4.5V3a1 1 0 011-1h1.4a1 1 0 011 1v1.5" />
		<path d="M4.5 4.5l.5 8.5a1 1 0 001 1h4a1 1 0 001-1l.5-8.5" />
		<path d="M6.7 7.3v4M9.3 7.3v4" />
	</svg>
);

interface MenuState {
	anchor: ContextMenuAnchor;
	note: Note;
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
		isCreatingNote,
		isSavingNote,
		isSharingNote,
	} = useNoteStore();

	const [query, setQuery] = useState("");
	const [isCreateOpen, setIsCreateOpen] = useState(false);
	const [menu, setMenu] = useState<MenuState | null>(null);
	const [pendingDelete, setPendingDelete] = useState<Note | null>(null);

	/*
	 * Открытые окна помнят id, а сама заметка каждый раз берётся из списка:
	 * иначе после «Поделиться» в окне осталась бы копия без токена ссылки.
	 */
	const [editingId, setEditingId] = useState<string | null>(null);
	const [shareId, setShareId] = useState<string | null>(null);

	const editingNote = notes.find((note) => note.id === editingId) ?? null;
	const shareTarget = notes.find((note) => note.id === shareId) ?? null;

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

	const menuNote = menu?.note;

	const handleConfirmDelete = () => {
		if (!pendingDelete) return;

		deleteNote(pendingDelete.id);

		// открытые окна ссылались на удалённую заметку
		if (editingId === pendingDelete.id) setEditingId(null);
		if (shareId === pendingDelete.id) setShareId(null);
		setPendingDelete(null);
	};

	return (
		<>
			<div className={n.listHeader}>
				<div className={n.sectionLabel}>Заметки</div>
				<button
					type="button"
					className={n.newNoteBtn}
					onClick={() => setIsCreateOpen(true)}
				>
					+ Новая заметка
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

			{visibleNotes.length === 0 ? (
				<div className={n.emptyState}>
					<span className={n.emptyIcon}>
						<NoteGlyph />
					</span>
					{isNotesLoading && "Загрузка…"}
					{isNotesError && "Не удалось загрузить заметки"}
					{!isNotesLoading &&
						!isNotesError &&
						(query.trim() ? "Ничего не найдено" : "Заметок пока нет")}
				</div>
			) : (
				<div className={n.card}>
					{visibleNotes.map((note) => {
						const snippet = toSnippet(note.content);

						return (
							<div key={note.id} className={n.noteRow}>
								{/* правый клик по строке — то же меню, что и по кнопке «⋯».
								    Висит на кнопке, а не на строке: у div нет роли, с которой
								    обработчик события был бы доступен с клавиатуры. */}
								<button
									type="button"
									className={n.noteOpen}
									onClick={() => setEditingId(note.id)}
									onContextMenu={(e) => {
										e.preventDefault();
										setMenu({ anchor: anchorFromPointer(e), note });
									}}
								>
									<span className={n.noteHead}>
										<span className={n.noteTitle}>
											{note.title.trim() || UNTITLED}
										</span>
										{/* расшаренные видно, не открывая заметку.
										    role="img": голый span не принимает aria-label,
										    а метка нужна — иначе состояние заметки видно
										    только зрячим */}
										{note.shareToken && (
											<span
												className={n.noteShared}
												role="img"
												title="Доступна по ссылке"
												aria-label="Доступна по ссылке"
											>
												<ShareIcon />
											</span>
										)}
										<span className={n.noteDate}>
											{formatUpdatedAt(note.updatedAt)}
										</span>
									</span>
									<span className={n.noteSnippet}>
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
											note,
										})
									}
								>
									{MENU_ICON}
								</button>
							</div>
						);
					})}
				</div>
			)}

			<ContextMenu.Root
				open={menu !== null}
				anchor={menu?.anchor ?? null}
				onOpenChange={() => setMenu(null)}
				label={menuNote?.title.trim() || UNTITLED}
			>
				{menuNote && (
					<>
						<ContextMenu.Item
							icon={LINK_ICON}
							onSelect={() => setShareId(menuNote.id)}
						>
							{menuNote.shareToken ? "Ссылка на заметку" : "Поделиться"}
						</ContextMenu.Item>
						<ContextMenu.Item
							icon={DOWNLOAD_ICON}
							onSelect={() => downloadNote(menuNote)}
						>
							Скачать .md
						</ContextMenu.Item>
						<ContextMenu.Item
							icon={TRASH_ICON}
							danger
							onSelect={() => setPendingDelete(menuNote)}
						>
							Удалить
						</ContextMenu.Item>
					</>
				)}
			</ContextMenu.Root>

			<CreateNoteModal
				open={isCreateOpen}
				isPending={isCreatingNote}
				onSubmit={(dto) =>
					createNote(dto, { onSuccess: () => setIsCreateOpen(false) })
				}
				onClose={() => setIsCreateOpen(false)}
			/>

			<EditNoteModal
				note={editingNote}
				isPending={isSavingNote}
				onSubmit={(dto) => {
					if (!editingId) return;
					// окно закрывается только после успеха: иначе при ошибке
					// сохранения набранный текст было бы уже не вернуть
					updateNote(
						{ id: editingId, dto },
						{ onSuccess: () => setEditingId(null) },
					);
				}}
				onClose={() => setEditingId(null)}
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
		</>
	);
}
