import { useEffect, useState } from "react";
import { toast } from "@/core/toast";
import type { Bookmark } from "@/entities/bookmark/bookmark";
import {
	createBookmarkApi,
	deleteBookmarkApi,
	listBookmarksApi,
	updateBookmarkApi,
} from "@/entities/bookmark/bookmark";
import type { Group } from "@/entities/bookmark/group";
import {
	createGroupApi,
	deleteGroupApi,
	listGroupsApi,
} from "@/entities/bookmark/group";
import { ConfirmDialog } from "@/shared/ui-kit/overlays";
import b from "./BookmarksPage.module.css";

const ALL_CATALOG_ID = "__all__";
const NO_CATALOG_ID = "";
const BOOKMARKS_LIMIT = 100;

function getHostname(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
}

function getAvatarColor(seed: string): string {
	let hash = 0;
	for (let i = 0; i < seed.length; i++) {
		hash = seed.charCodeAt(i) + ((hash << 5) - hash);
	}
	return `hsl(${Math.abs(hash) % 360} 60% 45%)`;
}

function OpenIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M6.5 3H3.5a1 1 0 00-1 1v9a1 1 0 001 1h9a1 1 0 001-1v-3" />
			<path d="M9.5 2H14v4.5" />
			<path d="M14 2L7 9" />
		</svg>
	);
}

function CopyIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
			<path d="M10.5 5.5V3.5a1 1 0 00-1-1h-6a1 1 0 00-1 1v6a1 1 0 001 1h2" />
		</svg>
	);
}

function EditIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M11 2.5l2.5 2.5-8 8-3 .5.5-3z" />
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

function BookmarkGlyph() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M4 2.5h8a.5.5 0 01.5.5v10.5l-4.5-2.7-4.5 2.7V3a.5.5 0 01.5-.5z" />
		</svg>
	);
}

export function BookmarksPage() {
	const [catalogs, setCatalogs] = useState<Group[]>([]);
	const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
	const [activeCatalogId, setActiveCatalogId] =
		useState<string>(ALL_CATALOG_ID);

	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const [isCreatingCatalog, setIsCreatingCatalog] = useState(false);
	const [newCatalogName, setNewCatalogName] = useState("");
	const [isSavingCatalog, setIsSavingCatalog] = useState(false);

	const [title, setTitle] = useState("");
	const [url, setUrl] = useState("");
	const [formCatalogId, setFormCatalogId] = useState<string>(NO_CATALOG_ID);
	const [isSavingBookmark, setIsSavingBookmark] = useState(false);

	const [editingId, setEditingId] = useState<string | null>(null);
	const [editTitle, setEditTitle] = useState("");
	const [editUrl, setEditUrl] = useState("");
	const [editCatalogId, setEditCatalogId] = useState<string>(NO_CATALOG_ID);
	const [isSavingEdit, setIsSavingEdit] = useState(false);

	const [pendingDeleteBookmark, setPendingDeleteBookmark] =
		useState<Bookmark | null>(null);
	const [pendingDeleteCatalog, setPendingDeleteCatalog] =
		useState<Group | null>(null);

	const loadBookmarks = async () => {
		const list = await listBookmarksApi({ limit: BOOKMARKS_LIMIT });
		setBookmarks(list.data);
	};

	useEffect(() => {
		(async () => {
			try {
				const [groupsResult, bookmarksResult] = await Promise.all([
					listGroupsApi(),
					listBookmarksApi({ limit: BOOKMARKS_LIMIT }),
				]);
				setCatalogs(groupsResult.data);
				setBookmarks(bookmarksResult.data);
			} catch {
				setError("Не удалось загрузить закладки");
			} finally {
				setIsLoading(false);
			}
		})();
	}, []);

	const handleCreateCatalog = async () => {
		const name = newCatalogName.trim();
		if (!name || isSavingCatalog) return;
		setIsSavingCatalog(true);
		try {
			const result = await createGroupApi({ name });
			setCatalogs((prev) => [...prev, result.data]);
			setNewCatalogName("");
			setIsCreatingCatalog(false);
			setActiveCatalogId(result.data.id);
			setFormCatalogId(result.data.id);
		} catch {
			setError("Не удалось создать каталог");
		} finally {
			setIsSavingCatalog(false);
		}
	};

	const handleCancelCreate = () => {
		setNewCatalogName("");
		setIsCreatingCatalog(false);
	};

	const handleDeleteCatalog = async (id: string) => {
		try {
			await deleteGroupApi(id);
			setCatalogs((prev) => prev.filter((c) => c.id !== id));
			if (activeCatalogId === id) setActiveCatalogId(ALL_CATALOG_ID);
			if (formCatalogId === id) setFormCatalogId(NO_CATALOG_ID);
			if (editCatalogId === id) setEditCatalogId(NO_CATALOG_ID);
			await loadBookmarks();
		} catch {
			setError("Не удалось удалить каталог");
		}
	};

	const handleConfirmDeleteCatalog = async () => {
		if (!pendingDeleteCatalog) return;
		await handleDeleteCatalog(pendingDeleteCatalog.id);
		setPendingDeleteCatalog(null);
	};

	const handleCreateBookmark = async () => {
		const trimmedTitle = title.trim();
		const trimmedUrl = url.trim();
		if (!trimmedTitle || !trimmedUrl || isSavingBookmark) return;
		setIsSavingBookmark(true);
		try {
			const result = await createBookmarkApi({
				title: trimmedTitle,
				url: trimmedUrl,
				groupId: formCatalogId || undefined,
			});
			setBookmarks((prev) => [result.data, ...prev]);
			setTitle("");
			setUrl("");
		} catch {
			setError("Не удалось создать закладку");
		} finally {
			setIsSavingBookmark(false);
		}
	};

	const handleDeleteBookmark = async (id: string) => {
		try {
			await deleteBookmarkApi(id);
			setBookmarks((prev) => prev.filter((bm) => bm.id !== id));
		} catch {
			setError("Не удалось удалить закладку");
		}
	};

	const handleConfirmDeleteBookmark = async () => {
		if (!pendingDeleteBookmark) return;
		await handleDeleteBookmark(pendingDeleteBookmark.id);
		setPendingDeleteBookmark(null);
	};

	const handleStartEdit = (bm: Bookmark) => {
		setEditingId(bm.id);
		setEditTitle(bm.title);
		setEditUrl(bm.url);
		setEditCatalogId(bm.groupId ?? NO_CATALOG_ID);
	};

	const handleCancelEdit = () => {
		setEditingId(null);
		setEditTitle("");
		setEditUrl("");
		setEditCatalogId(NO_CATALOG_ID);
	};

	const handleSaveEdit = async () => {
		const trimmedTitle = editTitle.trim();
		const trimmedUrl = editUrl.trim();
		if (!editingId || !trimmedTitle || !trimmedUrl || isSavingEdit) return;
		setIsSavingEdit(true);
		try {
			const result = await updateBookmarkApi(editingId, {
				title: trimmedTitle,
				url: trimmedUrl,
				groupId: editCatalogId || undefined,
			});
			setBookmarks((prev) =>
				prev.map((bm) => (bm.id === editingId ? result.data : bm)),
			);
			handleCancelEdit();
		} catch {
			setError("Не удалось сохранить закладку");
		} finally {
			setIsSavingEdit(false);
		}
	};

	const handleOpenBookmark = (bm: Bookmark) => {
		window.open(bm.url, "_blank", "noopener,noreferrer");
	};

	const handleCopyBookmark = (bm: Bookmark) => {
		navigator.clipboard.writeText(bm.url);
		toast({ title: "Ссылка скопирована", variant: "success" });
	};

	const countByCatalog = (catalogId: string) =>
		bookmarks.filter((bm) => bm.groupId === catalogId).length;

	const visibleBookmarks =
		activeCatalogId === ALL_CATALOG_ID
			? bookmarks
			: bookmarks.filter((bm) => bm.groupId === activeCatalogId);

	if (isLoading) {
		return <div className={b.emptyState}>Загрузка...</div>;
	}

	return (
		<>
			{error && <div className={b.emptyState}>{error}</div>}

			<div className={b.sectionLabel}>Каталоги</div>
			<div className={b.catalogRow}>
				<button
					type="button"
					className={`${b.chip} ${activeCatalogId === ALL_CATALOG_ID ? b.chipActive : ""}`}
					onClick={() => setActiveCatalogId(ALL_CATALOG_ID)}
				>
					Все
					<span className={b.chipCount}>{bookmarks.length}</span>
				</button>

				{catalogs.map((c) => (
					<span
						key={c.id}
						className={`${b.chip} ${activeCatalogId === c.id ? b.chipActive : ""}`}
						onClick={() => setActiveCatalogId(c.id)}
					>
						{c.name}
						<span className={b.chipCount}>{countByCatalog(c.id)}</span>
						<button
							type="button"
							className={b.chipDelete}
							onClick={(e) => {
								e.stopPropagation();
								setPendingDeleteCatalog(c);
							}}
							aria-label={`Удалить каталог ${c.name}`}
						>
							×
						</button>
					</span>
				))}

				{!isCreatingCatalog && (
					<button
						type="button"
						className={`${b.chip} ${b.addChip}`}
						onClick={() => setIsCreatingCatalog(true)}
					>
						+ Создать каталог
					</button>
				)}
			</div>

			{isCreatingCatalog && (
				<div className={b.inputRow}>
					<input
						className={b.textInput}
						type="text"
						placeholder="Название каталога"
						value={newCatalogName}
						onChange={(e) => setNewCatalogName(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") handleCreateCatalog();
							if (e.key === "Escape") handleCancelCreate();
						}}
						autoFocus
					/>
					<button
						type="button"
						className={b.sendBtn}
						onClick={handleCreateCatalog}
						disabled={!newCatalogName.trim() || isSavingCatalog}
					>
						Создать
					</button>
					<button
						type="button"
						className={b.cancelBtn}
						onClick={handleCancelCreate}
					>
						Отмена
					</button>
				</div>
			)}

			<div className={b.sectionLabel}>Новая закладка</div>
			<div className={b.formCard}>
				<div className={b.formRow}>
					<input
						className={b.textInput}
						type="text"
						placeholder="Название"
						value={title}
						onChange={(e) => setTitle(e.target.value)}
					/>
				</div>
				<div className={b.formRow}>
					<input
						className={b.textInput}
						type="url"
						placeholder="https://..."
						value={url}
						onChange={(e) => setUrl(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") handleCreateBookmark();
						}}
					/>
					<select
						className={b.catalogSelect}
						value={formCatalogId}
						onChange={(e) => setFormCatalogId(e.target.value)}
					>
						<option value={NO_CATALOG_ID}>Без каталога</option>
						{catalogs.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name}
							</option>
						))}
					</select>
					<button
						type="button"
						className={b.sendBtn}
						onClick={handleCreateBookmark}
						disabled={!title.trim() || !url.trim() || isSavingBookmark}
					>
						Добавить
					</button>
				</div>
			</div>

			<div className={b.sectionLabel}>
				Закладки
				{activeCatalogId !== ALL_CATALOG_ID &&
					` · ${catalogs.find((c) => c.id === activeCatalogId)?.name ?? ""}`}
			</div>

			{visibleBookmarks.length === 0 ? (
				<div className={b.emptyState}>
					<span className={b.emptyIcon}>
						<BookmarkGlyph />
					</span>
					В этом каталоге пока нет закладок
				</div>
			) : (
				<div className={b.card}>
					{visibleBookmarks.map((bm) => {
						const hostname = getHostname(bm.url);

						if (bm.id === editingId) {
							return (
								<div
									key={bm.id}
									className={`${b.bookmarkRow} ${b.bookmarkRowEditing}`}
								>
									<div className={b.editRow}>
										<input
											className={b.editInput}
											type="text"
											placeholder="Название"
											value={editTitle}
											onChange={(e) => setEditTitle(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Escape") handleCancelEdit();
											}}
											autoFocus
										/>
										<input
											className={b.editInput}
											type="url"
											placeholder="https://..."
											value={editUrl}
											onChange={(e) => setEditUrl(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter") handleSaveEdit();
												if (e.key === "Escape") handleCancelEdit();
											}}
										/>
										<select
											className={b.editSelect}
											value={editCatalogId}
											onChange={(e) => setEditCatalogId(e.target.value)}
										>
											<option value={NO_CATALOG_ID}>Без каталога</option>
											{catalogs.map((c) => (
												<option key={c.id} value={c.id}>
													{c.name}
												</option>
											))}
										</select>
										<button
											type="button"
											className={b.saveBtn}
											onClick={handleSaveEdit}
											disabled={
												!editTitle.trim() || !editUrl.trim() || isSavingEdit
											}
										>
											Сохранить
										</button>
										<button
											type="button"
											className={b.cancelBtn}
											onClick={handleCancelEdit}
										>
											Отмена
										</button>
									</div>
								</div>
							);
						}

						return (
							<div key={bm.id} className={b.bookmarkRow}>
								<div
									className={b.avatar}
									style={{ background: getAvatarColor(hostname) }}
								>
									{hostname.charAt(0).toUpperCase()}
								</div>
								<div className={b.bookmarkInfo}>
									<a
										className={b.bookmarkTitle}
										href={bm.url}
										target="_blank"
										rel="noopener noreferrer"
									>
										{bm.title}
									</a>
									<span className={b.bookmarkUrl}>{hostname}</span>
								</div>
								<div className={b.bookmarkActions}>
									<button
										type="button"
										className={b.openBtn}
										onClick={() => handleOpenBookmark(bm)}
									>
										<OpenIcon />
										<span className={b.openBtnLabel}>Открыть</span>
									</button>
									<button
										type="button"
										className={b.iconBtn}
										onClick={() => handleStartEdit(bm)}
										aria-label="Редактировать закладку"
										title="Редактировать закладку"
									>
										<EditIcon />
									</button>
									<button
										type="button"
										className={b.iconBtn}
										onClick={() => handleCopyBookmark(bm)}
										aria-label="Копировать ссылку"
										title="Копировать ссылку"
									>
										<CopyIcon />
									</button>
									<button
										type="button"
										className={`${b.iconBtn} ${b.iconBtnDanger}`}
										onClick={() => setPendingDeleteBookmark(bm)}
										aria-label="Удалить закладку"
										title="Удалить закладку"
									>
										<TrashIcon />
									</button>
								</div>
							</div>
						);
					})}
				</div>
			)}

			<ConfirmDialog
				open={pendingDeleteBookmark !== null}
				title="Удалить закладку?"
				description={
					pendingDeleteBookmark
						? `«${pendingDeleteBookmark.title}» будет удалена безвозвратно.`
						: undefined
				}
				onConfirm={handleConfirmDeleteBookmark}
				onCancel={() => setPendingDeleteBookmark(null)}
			/>

			<ConfirmDialog
				open={pendingDeleteCatalog !== null}
				title="Удалить каталог?"
				description={
					pendingDeleteCatalog
						? `«${pendingDeleteCatalog.name}» будет удалён безвозвратно.`
						: undefined
				}
				onConfirm={handleConfirmDeleteCatalog}
				onCancel={() => setPendingDeleteCatalog(null)}
			/>
		</>
	);
}
