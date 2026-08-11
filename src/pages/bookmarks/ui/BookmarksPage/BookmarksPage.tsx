import { useEffect, useState } from "react";
import { toast } from "@/core/toast";
import type {
	Bookmark,
	CreateBookmarkDTO,
	UpdateBookmarkDTO,
} from "@/entities/bookmark/bookmark";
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
import { CreateBookmarkModal } from "@/features/bookmark/create-bookmark";
import { CreateGroupModal } from "@/features/bookmark/create-group";
import { EditBookmarkModal } from "@/features/bookmark/edit-bookmark";
import { ConfirmDialog } from "@/shared/ui-kit/overlays";
import b from "./BookmarksPage.module.css";

const ALL_CATALOG_ID = "__all__";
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

	const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
	const [isSavingCatalog, setIsSavingCatalog] = useState(false);

	const [isBookmarkModalOpen, setIsBookmarkModalOpen] = useState(false);
	const [isSavingBookmark, setIsSavingBookmark] = useState(false);

	const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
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

	const handleCreateCatalog = async (name: string) => {
		setIsSavingCatalog(true);
		try {
			const result = await createGroupApi({ name });
			setCatalogs((prev) => [...prev, result.data]);
			setActiveCatalogId(result.data.id);
			setIsCatalogModalOpen(false);
		} catch {
			setError("Не удалось создать каталог");
		} finally {
			setIsSavingCatalog(false);
		}
	};

	const handleConfirmDeleteCatalog = async () => {
		if (!pendingDeleteCatalog) return;

		try {
			await deleteGroupApi(pendingDeleteCatalog.id);
			setCatalogs((prev) =>
				prev.filter((c) => c.id !== pendingDeleteCatalog.id),
			);
			if (activeCatalogId === pendingDeleteCatalog.id) {
				setActiveCatalogId(ALL_CATALOG_ID);
			}
			// закладки удалённого каталога остались без него — список перечитываем
			await loadBookmarks();
		} catch {
			setError("Не удалось удалить каталог");
		}
		setPendingDeleteCatalog(null);
	};

	const handleCreateBookmark = async (dto: CreateBookmarkDTO) => {
		setIsSavingBookmark(true);
		try {
			const result = await createBookmarkApi(dto);
			setBookmarks((prev) => [result.data, ...prev]);
			setIsBookmarkModalOpen(false);
		} catch {
			setError("Не удалось создать закладку");
		} finally {
			setIsSavingBookmark(false);
		}
	};

	const handleSaveEdit = async (dto: UpdateBookmarkDTO) => {
		if (!editingBookmark) return;

		setIsSavingEdit(true);
		try {
			const result = await updateBookmarkApi(editingBookmark.id, dto);
			setBookmarks((prev) =>
				prev.map((bm) => (bm.id === editingBookmark.id ? result.data : bm)),
			);
			// окно закрывается только после успеха: иначе при ошибке сохранения
			// набранный текст было бы уже не вернуть
			setEditingBookmark(null);
		} catch {
			setError("Не удалось сохранить закладку");
		} finally {
			setIsSavingEdit(false);
		}
	};

	const handleConfirmDeleteBookmark = async () => {
		if (!pendingDeleteBookmark) return;

		try {
			await deleteBookmarkApi(pendingDeleteBookmark.id);
			setBookmarks((prev) =>
				prev.filter((bm) => bm.id !== pendingDeleteBookmark.id),
			);
			if (editingBookmark?.id === pendingDeleteBookmark.id) {
				setEditingBookmark(null);
			}
		} catch {
			setError("Не удалось удалить закладку");
		}
		setPendingDeleteBookmark(null);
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

				<button
					type="button"
					className={`${b.chip} ${b.addChip}`}
					onClick={() => setIsCatalogModalOpen(true)}
				>
					+ Создать каталог
				</button>
			</div>

			<div className={b.listHeader}>
				<div className={b.sectionLabel}>
					Закладки
					{activeCatalogId !== ALL_CATALOG_ID &&
						` · ${catalogs.find((c) => c.id === activeCatalogId)?.name ?? ""}`}
				</div>
				<button
					type="button"
					className={b.newBookmarkBtn}
					onClick={() => setIsBookmarkModalOpen(true)}
				>
					+ Новая закладка
				</button>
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
										onClick={() => setEditingBookmark(bm)}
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

			<CreateGroupModal
				open={isCatalogModalOpen}
				isPending={isSavingCatalog}
				onSubmit={handleCreateCatalog}
				onClose={() => setIsCatalogModalOpen(false)}
			/>

			<CreateBookmarkModal
				open={isBookmarkModalOpen}
				groups={catalogs}
				defaultGroupId={
					activeCatalogId === ALL_CATALOG_ID ? null : activeCatalogId
				}
				isPending={isSavingBookmark}
				onSubmit={handleCreateBookmark}
				onClose={() => setIsBookmarkModalOpen(false)}
			/>

			<EditBookmarkModal
				bookmark={editingBookmark}
				groups={catalogs}
				isPending={isSavingEdit}
				onSubmit={handleSaveEdit}
				onClose={() => setEditingBookmark(null)}
			/>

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
