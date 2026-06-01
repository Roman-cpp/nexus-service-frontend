import { useState } from "react";
import s from "./../../fileshare/ui/FilesharePage.module.css";
import b from "./BookmarksPage.module.css";

interface Catalog {
	id: string;
	name: string;
}

interface Bookmark {
	id: string;
	title: string;
	url: string;
	catalogId: string;
}

const ALL_CATALOG_ID = "__all__";

const PLACEHOLDER_CATALOGS: Catalog[] = [
	{ id: "c1", name: "Работа" },
	{ id: "c2", name: "Чтение" },
];

const PLACEHOLDER_BOOKMARKS: Bookmark[] = [
	{
		id: "1",
		title: "Пример закладки",
		url: "https://example.com",
		catalogId: "c1",
	},
];

export function BookmarksPage() {
	const [catalogs, setCatalogs] = useState<Catalog[]>(PLACEHOLDER_CATALOGS);
	const [bookmarks, setBookmarks] = useState<Bookmark[]>(PLACEHOLDER_BOOKMARKS);
	const [activeCatalogId, setActiveCatalogId] =
		useState<string>(ALL_CATALOG_ID);

	const [isCreatingCatalog, setIsCreatingCatalog] = useState(false);
	const [newCatalogName, setNewCatalogName] = useState("");

	const [title, setTitle] = useState("");
	const [url, setUrl] = useState("");
	const [formCatalogId, setFormCatalogId] = useState<string>(
		PLACEHOLDER_CATALOGS[0]?.id ?? "",
	);

	const handleCreateCatalog = () => {
		const name = newCatalogName.trim();
		if (!name) return;
		const id = `c${Date.now()}`;
		setCatalogs((prev) => [...prev, { id, name }]);
		setNewCatalogName("");
		setIsCreatingCatalog(false);
		setActiveCatalogId(id);
		setFormCatalogId(id);
	};

	const handleCancelCreate = () => {
		setNewCatalogName("");
		setIsCreatingCatalog(false);
	};

	const handleDeleteCatalog = (id: string) => {
		setCatalogs((prev) => prev.filter((c) => c.id !== id));
		setBookmarks((prev) => prev.filter((bm) => bm.catalogId !== id));
		if (activeCatalogId === id) setActiveCatalogId(ALL_CATALOG_ID);
		if (formCatalogId === id) setFormCatalogId(catalogs[0]?.id ?? "");
	};

	const countByCatalog = (catalogId: string) =>
		bookmarks.filter((bm) => bm.catalogId === catalogId).length;

	const visibleBookmarks =
		activeCatalogId === ALL_CATALOG_ID
			? bookmarks
			: bookmarks.filter((bm) => bm.catalogId === activeCatalogId);

	return (
		<>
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
						className={s.sendBtn}
						onClick={handleCreateCatalog}
						disabled={!newCatalogName.trim()}
					>
						Создать
					</button>
					<button className={b.cancelBtn} onClick={handleCancelCreate}>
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
				/>
				<select
					className={b.catalogSelect}
					value={formCatalogId}
					onChange={(e) => setFormCatalogId(e.target.value)}
					disabled={catalogs.length === 0}
				>
					{catalogs.length === 0 && <option value="">Нет каталогов</option>}
					{catalogs.map((c) => (
						<option key={c.id} value={c.id}>
							{c.name}
						</option>
					))}
				</select>
				<button className={s.sendBtn} disabled>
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
									<button className={s.copyBtn} disabled>
										Копировать
									</button>
									<button className={s.deleteBtn} disabled>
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
