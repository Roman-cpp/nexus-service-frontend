import { useEffect, useState } from "react";
import type { Bookmark } from "@/entities/bookmar/bookmark";
import {
	createBookmarkApi,
	deleteBookmarkApi,
	listBookmarksApi,
} from "@/entities/bookmar/bookmark";
import type { Group } from "@/entities/bookmar/group";
import {
	createGroupApi,
	deleteGroupApi,
	listGroupsApi,
} from "@/entities/bookmar/group";
import s from "./../../fileshare/ui/FilesharePage.module.css";
import b from "./BookmarksPage.module.css";

const ALL_CATALOG_ID = "__all__";
const NO_CATALOG_ID = "";
const BOOKMARKS_LIMIT = 100;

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
			await loadBookmarks();
		} catch {
			setError("Не удалось удалить каталог");
		}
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

	const handleCopyBookmark = (bm: Bookmark) => {
		navigator.clipboard.writeText(bm.url);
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

			<div className={s.sectionLabel}>Каталоги</div>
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
								handleDeleteCatalog(c.id);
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
				<div className={s.inputRow}>
					<input
						className={s.textInput}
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
						className={s.sendBtn}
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

			<div className={s.sectionLabel}>Новая закладка</div>
			<div className={s.inputRow}>
				<input
					className={s.textInput}
					type="text"
					placeholder="Название"
					value={title}
					onChange={(e) => setTitle(e.target.value)}
				/>
			</div>
			<div className={s.inputRow}>
				<input
					className={s.textInput}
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
					className={s.sendBtn}
					onClick={handleCreateBookmark}
					disabled={!title.trim() || !url.trim() || isSavingBookmark}
				>
					Добавить
				</button>
			</div>

			<div className={s.sectionLabel}>
				Закладки
				{activeCatalogId !== ALL_CATALOG_ID &&
					` · ${catalogs.find((c) => c.id === activeCatalogId)?.name ?? ""}`}
			</div>

			{visibleBookmarks.length === 0 ? (
				<div className={b.emptyState}>В этом каталоге пока нет закладок</div>
			) : (
				<table className={s.msgTable}>
					<tbody>
						{visibleBookmarks.map((bm) => (
							<tr key={bm.id} className={s.msgRow}>
								<td className={s.msgCell}>
									<a href={bm.url} target="_blank" rel="noopener noreferrer">
										{bm.title}
									</a>
								</td>
								<td className={s.msgAction}>
									<button
										type="button"
										className={s.copyBtn}
										onClick={() => handleCopyBookmark(bm)}
									>
										Копировать
									</button>
									<button
										type="button"
										className={s.deleteBtn}
										onClick={() => handleDeleteBookmark(bm.id)}
									>
										Удалить
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
		</>
	);
}
