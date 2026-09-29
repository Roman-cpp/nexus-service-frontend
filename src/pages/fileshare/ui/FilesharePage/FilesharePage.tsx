import {
	anchorFromElement,
	anchorFromPointer,
	ConfirmDialog,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { Catalog } from "@/entities/fileshares/catalog";
import { useCatalogStore } from "@/entities/fileshares/catalog";
import type { FileShareListItem } from "@/entities/fileshares/file";
import {
	createTextFile,
	downloadFileshareApi,
	isBinaryFile,
	isCodeFile,
	isImageFile,
	isJsonFile,
	isMarkdownFile,
	fileshareKeys,
	isPdfFile,
	isTextFile,
	useFileshareStore,
} from "@/entities/fileshares/file";
import type {
	EditContentTarget,
	ImagePreviewTarget,
	JsonPreviewTarget,
	MarkdownPreviewTarget,
	MediaPreviewTarget,
	MoveEntryTarget,
	PdfPreviewTarget,
	RenameTarget,
	TextPreviewTarget,
} from "@/features/fileshare";
import {
	CreateCatalogModal,
	CreateTextFileModal,
	copyFileshareLink,
	downloadAllFileshares,
	EditContentModal,
	FileDropZone,
	ImagePreviewModal,
	JsonPreviewModal,
	MarkdownPreviewModal,
	MediaPreviewModal,
	MoveEntryModal,
	PdfPreviewModal,
	RenameEntryModal,
	TextPreviewModal,
} from "@/features/fileshare";
import type { FileItem, FileType } from "../../model/types";
import { FileCard } from "../FileCard";
import s from "./FilesharePage.module.css";

function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} Б`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function formatDate(iso: string): string {
	const date = new Date(iso);
	const now = new Date();
	const diffDays = Math.floor(
		(now.setHours(0, 0, 0, 0) - date.setHours(0, 0, 0, 0)) / 86400000,
	);
	if (diffDays === 0) return "Сегодня";
	if (diffDays === 1) return "Вчера";
	return `${diffDays} дн. назад`;
}

function toFileType(fileName: string, contentType: string): FileType {
	if (isMarkdownFile(fileName, contentType)) return "md";
	// до isTextFile и isCodeFile: оба забирают json себе, а у него своё окно
	if (isJsonFile(fileName, contentType)) return "json";
	if (isPdfFile(fileName, contentType)) return "pdf";
	if (isImageFile(fileName, contentType)) return "img";
	if (isTextFile(fileName, contentType)) return "txt";
	if (contentType.startsWith("video/")) return "vid";
	if (contentType.startsWith("audio/")) return "aud";
	if (contentType.includes("zip") || contentType.includes("archive"))
		return "zip";
	if (isCodeFile(fileName)) return "code";
	return "doc";
}

function toFileItem(f: FileShareListItem): FileItem {
	return {
		id: f.id,
		token: f.token,
		name: f.fileName,
		size: formatBytes(f.size),
		date: formatDate(f.createdAt),
		downloads: f.downloads,
		type: toFileType(f.fileName, f.contentType),
		access: "public",
	};
}

const FOLDER_ICON = (
	<svg
		viewBox="0 0 16 16"
		fill="none"
		stroke="currentColor"
		strokeWidth="1.5"
		strokeLinecap="round"
		strokeLinejoin="round"
	>
		<path d="M2 4.5A1.5 1.5 0 013.5 3h2.586a1 1 0 01.707.293L8.5 5H12.5A1.5 1.5 0 0114 6.5v5A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5v-7z" />
	</svg>
);

const RENAME_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M11 2.5l2.5 2.5-8 8-3 .5.5-3z" />
	</svg>
);

const MOVE_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M2 4.5A1.5 1.5 0 013.5 3h2.586a1 1 0 01.707.293L8.5 5H12.5A1.5 1.5 0 0114 6.5v5A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5v-7z" />
		<path d="M6.5 9h4M9 7.5L10.5 9 9 10.5" />
	</svg>
);

const MENU_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<circle cx="3.5" cy="8" r="1.2" />
		<circle cx="8" cy="8" r="1.2" />
		<circle cx="12.5" cy="8" r="1.2" />
	</svg>
);

const NEW_FILE_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M9 1.5H4.5A1.5 1.5 0 003 3v10a1.5 1.5 0 001.5 1.5h7A1.5 1.5 0 0013 13V5.5L9 1.5z" />
		<path d="M9 1.5V5.5H13" />
	</svg>
);

const NEW_FOLDER_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M2 4.5A1.5 1.5 0 013.5 3h2.586a1 1 0 01.707.293L8.5 5H12.5A1.5 1.5 0 0114 6.5v5A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5v-7z" />
		<path d="M8 7.5v4M6 9.5h4" />
	</svg>
);

const EDIT_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M9 1.5H4.5A1.5 1.5 0 003 3v10a1.5 1.5 0 001.5 1.5h7A1.5 1.5 0 0013 13V9" />
		<path d="M11.5 2l2.5 2.5-5 5-3 .5.5-3z" />
	</svg>
);

const DOWNLOAD_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M8 10.5V3M4.5 7L8 10.5 11.5 7M3 13h10" />
	</svg>
);

const LINK_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M6.5 9.5a2.5 2.5 0 003.5 0l2-2a2.5 2.5 0 00-3.5-3.5l-.8.8" />
		<path d="M9.5 6.5a2.5 2.5 0 00-3.5 0l-2 2a2.5 2.5 0 003.5 3.5l.8-.8" />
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

/**
 * Правый клик по свободному месту открывает меню создания только на десктопе:
 * на мобильном те же действия остаются кнопками на панели, потому что правого
 * клика там нет.
 *
 * Порог обязан совпадать с `@media (min-width: 641px)` в FilesharePage.module.css,
 * который прячет эти кнопки, — иначе на какой-то ширине не окажется ни меню,
 * ни кнопок.
 */
function isDesktopViewport(): boolean {
	return window.matchMedia("(min-width: 641px)").matches;
}

interface BreadcrumbEntry {
	id: string | null;
	name: string;
}

/**
 * Карточка, по которой вызвали меню. У файла есть ещё и токен: из него
 * собирается публичная ссылка для пункта «Скопировать ссылку».
 */
type MenuTarget =
	| { kind: "folder"; id: string; name: string }
	| { kind: "file"; id: string; name: string; token: string };

interface MenuState {
	anchor: ContextMenuAnchor;
	target: MenuTarget;
}

export function FilesharePage() {
	const queryClient = useQueryClient();
	const [searchParams, setSearchParams] = useSearchParams();
	const catalogId = searchParams.get("catalogId");

	const {
		catalogs: currentFolders,
		createCatalog,
		deleteCatalog,
		renameCatalog,
		moveCatalog,
		isCreatingCatalog,
		isRenamingCatalog,
		isMovingCatalog,
	} = useCatalogStore({ parentId: catalogId });
	const {
		files: rawFiles,
		deleteFileshare,
		updateFileshare,
		uploadFileshare,
		isUpdating,
		isUploading,
	} = useFileshareStore({
		filters: { catalogId },
	});
	const currentFiles = useMemo<FileItem[]>(
		() => rawFiles.map(toFileItem),
		[rawFiles],
	);

	const [breadcrumb, setBreadcrumb] = useState<BreadcrumbEntry[]>([
		{ id: null, name: "Диск" },
	]);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [isCreateOpen, setIsCreateOpen] = useState(false);
	const [isCreateFileOpen, setIsCreateFileOpen] = useState(false);
	const [pendingDelete, setPendingDelete] = useState<
		| { kind: "file"; id: string; name: string }
		| { kind: "folder"; id: string; name: string }
		| null
	>(null);
	const [menu, setMenu] = useState<MenuState | null>(null);
	const [createMenu, setCreateMenu] = useState<ContextMenuAnchor | null>(null);
	const [renameTarget, setRenameTarget] = useState<RenameTarget | null>(null);
	const [moveTarget, setMoveTarget] = useState<MoveEntryTarget | null>(null);
	const [editTarget, setEditTarget] = useState<EditContentTarget | null>(null);
	const [preview, setPreview] = useState<MarkdownPreviewTarget | null>(null);
	const [jsonPreview, setJsonPreview] = useState<JsonPreviewTarget | null>(
		null,
	);
	const [imagePreview, setImagePreview] = useState<ImagePreviewTarget | null>(
		null,
	);
	const [pdfPreview, setPdfPreview] = useState<PdfPreviewTarget | null>(null);
	const [textPreview, setTextPreview] = useState<TextPreviewTarget | null>(
		null,
	);
	const [mediaPreview, setMediaPreview] = useState<MediaPreviewTarget | null>(
		null,
	);
	const [isDownloadingArchive, setIsDownloadingArchive] = useState(false);

	/**
	 * У markdown, картинок, PDF, видео и аудио своя модалка. Всё остальное
	 * пробуем показать текстом: заведомо двоичные форматы уходят сразу на
	 * скачивание, а по остальным последнее слово за сервером — он смотрит
	 * на сами байты и на отказ отвечает 415, который модалка объясняет.
	 *
	 * Оптимизм здесь намеренный: расширений на свете больше, чем можно
	 * перечислить, и не открыть читаемый файл обиднее, чем показать
	 * сообщение про двоичное содержимое.
	 */
	function openFile(file: FileItem) {
		setSelectedId(file.id);
		if (file.type === "md") {
			setPreview({ token: file.token, name: file.name });
		} else if (file.type === "json") {
			setJsonPreview({ token: file.token, name: file.name });
		} else if (file.type === "img") {
			setImagePreview({ token: file.token, name: file.name });
		} else if (file.type === "pdf") {
			setPdfPreview({ token: file.token, name: file.name });
		} else if (file.type === "vid" || file.type === "aud") {
			setMediaPreview({
				token: file.token,
				name: file.name,
				kind: file.type === "vid" ? "video" : "audio",
			});
		} else if (isBinaryFile(file.name)) {
			downloadFileshareApi(file.token);
		} else {
			setTextPreview({ token: file.token, name: file.name });
		}
	}

	function openMenu(anchor: ContextMenuAnchor, target: MenuTarget) {
		setSelectedId(target.id);
		setMenu({ anchor, target });
	}

	// в отдельной константе, а не menu?.target по месту: так сужение по kind
	// доживает до колбэков пунктов
	const menuTarget = menu?.target;

	function submitRename(name: string) {
		if (!renameTarget) return;

		const onSuccess = () => setRenameTarget(null);
		if (renameTarget.kind === "folder") {
			renameCatalog({ id: renameTarget.id, dto: { name } }, { onSuccess });
		} else {
			updateFileshare(
				{ id: renameTarget.id, dto: { fileName: name } },
				{ onSuccess },
			);
		}
	}

	function submitMove(targetCatalogId: string | null) {
		if (!moveTarget) return;

		const onSuccess = () => {
			setMoveTarget(null);
			// запись уехала из текущего каталога — выделять больше нечего
			setSelectedId(null);
		};

		if (moveTarget.kind === "folder") {
			moveCatalog(
				{ id: moveTarget.id, parentId: targetCatalogId },
				{ onSuccess },
			);
		} else {
			updateFileshare(
				{ id: moveTarget.id, dto: { catalogId: targetCatalogId } },
				{ onSuccess },
			);
		}
	}

	function confirmDelete() {
		if (!pendingDelete) return;
		if (pendingDelete.kind === "file") {
			deleteFileshare(pendingDelete.id);
		} else {
			// Каталог удаляется со всем содержимым — списки файлов тоже
			// устарели, а не только список каталогов.
			deleteCatalog(pendingDelete.id, {
				onSuccess: () =>
					queryClient.invalidateQueries({ queryKey: fileshareKeys.lists() }),
			});
		}
		setSelectedId(null);
		setPendingDelete(null);
	}

	function navigateInto(folder: Catalog) {
		setSearchParams({ catalogId: folder.id });
		setBreadcrumb((prev) => [...prev, { id: folder.id, name: folder.name }]);
		setSelectedId(null);
	}

	function navigateToCrumb(index: number) {
		const crumb = breadcrumb[index];
		if (crumb.id) {
			setSearchParams({ catalogId: crumb.id });
		} else {
			setSearchParams({});
		}
		setBreadcrumb((prev) => prev.slice(0, index + 1));
		setSelectedId(null);
	}

	function submitCreateCatalog(name: string) {
		createCatalog(
			{ name, parentId: catalogId },
			{ onSuccess: () => setIsCreateOpen(false) },
		);
	}

	/**
	 * Файл создаётся пустым и уходит той же загрузкой, что и файл с диска, —
	 * отдельного эндпоинта для этого не нужно. Наполняют его потом, через
	 * «Редактировать».
	 *
	 * allowEmpty снимает проверку на нулевой размер: здесь это осмысленная
	 * заготовка, а не признак недоступного файла из облака.
	 */
	function submitCreateTextFile(fileName: string) {
		uploadFileshare(
			{ file: createTextFile(fileName, ""), catalogId, allowEmpty: true },
			{ onSuccess: () => setIsCreateFileOpen(false) },
		);
	}

	async function handleDownloadAll() {
		setIsDownloadingArchive(true);
		try {
			await downloadAllFileshares();
		} finally {
			setIsDownloadingArchive(false);
		}
	}

	const isEmpty = currentFolders.length === 0 && currentFiles.length === 0;

	return (
		<FileDropZone catalogId={catalogId}>
			{/* Правый клик по карточке гасится её собственным обработчиком через
			    preventDefault, поэтому сюда долетают только клики по пустому
			    месту — отдельная проверка цели не нужна. */}
			<div
				className={s.canvas}
				onContextMenu={(e) => {
					if (e.defaultPrevented || !isDesktopViewport()) return;
					e.preventDefault();
					setCreateMenu(anchorFromPointer(e));
				}}
			>
				<div className={s.toolbar}>
					<nav className={s.breadcrumb}>
						{breadcrumb.map((crumb, i) => (
							<span key={i} className={s.breadcrumbEntry}>
								{i > 0 && <span className={s.sep}>/</span>}
								<button
									type="button"
									className={`${s.crumbBtn} ${i === breadcrumb.length - 1 ? s.crumbActive : ""}`}
									onClick={() => navigateToCrumb(i)}
									disabled={i === breadcrumb.length - 1}
								>
									{crumb.name}
								</button>
							</span>
						))}
					</nav>

					<button
						className={s.newFolderBtn}
						onClick={() => setIsCreateFileOpen(true)}
						title="Создать текстовый файл"
						type="button"
					>
						<svg
							viewBox="0 0 16 16"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.6"
							strokeLinecap="round"
							strokeLinejoin="round"
							width="14"
							height="14"
						>
							<path d="M9 1.5H4.5A1.5 1.5 0 003 3v10a1.5 1.5 0 001.5 1.5h7A1.5 1.5 0 0013 13V5.5L9 1.5z" />
							<path d="M9 1.5V5.5H13" />
						</svg>
						Файл
					</button>

					<button
						className={s.newFolderBtn}
						onClick={() => setIsCreateOpen(true)}
						title="Создать каталог"
						type="button"
					>
						<svg
							viewBox="0 0 16 16"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.6"
							strokeLinecap="round"
							strokeLinejoin="round"
							width="14"
							height="14"
						>
							<path d="M2 4.5A1.5 1.5 0 013.5 3h2.586a1 1 0 01.707.293L8.5 5H12.5A1.5 1.5 0 0114 6.5v5A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5v-7z" />
							<path d="M8 7.5v4M6 9.5h4" />
						</svg>
						Новый каталог
					</button>

					<button
						className={s.newFolderBtn}
						onClick={handleDownloadAll}
						disabled={isDownloadingArchive}
						title="Скачать все файлы из всех каталогов одним ZIP-архивом"
						type="button"
					>
						<svg
							viewBox="0 0 16 16"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.6"
							strokeLinecap="round"
							strokeLinejoin="round"
							width="14"
							height="14"
						>
							<path d="M8 10.5V3M4.5 7L8 10.5 11.5 7M3 13h10" />
						</svg>
						{isDownloadingArchive ? "Скачиваю…" : "Скачать всё"}
					</button>
				</div>

				{currentFolders.length > 0 && (
					<>
						<div className={s.sectionLabel}>Каталоги</div>
						<div className={`${s.filesGrid} ${s.folderGrid}`}>
							{currentFolders.map((folder) => (
								<div
									key={folder.id}
									className={s.folderCard}
									onDoubleClick={() => navigateInto(folder)}
									onClick={() => setSelectedId(folder.id)}
									onContextMenu={(e) => {
										e.preventDefault();
										openMenu(anchorFromPointer(e), {
											kind: "folder",
											id: folder.id,
											name: folder.name,
										});
									}}
									data-selected={selectedId === folder.id}
									title="Дважды нажмите для открытия"
								>
									{/* кнопка дублирует правый клик: на тач-устройствах его нет,
								    а с клавиатуры до меню иначе не добраться */}
									<button
										type="button"
										className={s.menuBtn}
										aria-label={`Действия с каталогом «${folder.name}»`}
										title="Действия"
										onClick={(e) => {
											e.stopPropagation();
											openMenu(anchorFromElement(e.currentTarget), {
												kind: "folder",
												id: folder.id,
												name: folder.name,
											});
										}}
									>
										{MENU_ICON}
									</button>

									<div className={s.folderThumb}>{FOLDER_ICON}</div>
									<div className={s.folderName}>{folder.name}</div>
								</div>
							))}
						</div>
					</>
				)}

				{currentFiles.length > 0 && (
					<>
						<div className={s.sectionLabel}>Файлы</div>
						<div className={s.filesGrid}>
							{currentFiles.map((file) => (
								<FileCard
									key={file.id}
									file={file}
									selected={selectedId === file.id}
									onSelect={() => openFile(file)}
									onMenu={(anchor) =>
										openMenu(anchor, {
											kind: "file",
											id: file.id,
											name: file.name,
											token: file.token,
										})
									}
								/>
							))}
						</div>
					</>
				)}

				{isEmpty && (
					<div className={s.empty}>
						<svg
							viewBox="0 0 48 48"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.5"
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<path d="M6 14a4 4 0 014-4h7.757a2 2 0 011.414.586L22 14H38a4 4 0 014 4v18a4 4 0 01-4 4H10a4 4 0 01-4-4V14z" />
						</svg>
						<span>Каталог пуст</span>
						<span className={s.emptyHint}>
							Перетащите файлы сюда, чтобы загрузить
						</span>
					</div>
				)}
			</div>

			{/* У каталога нет пунктов «Скачать» и «Скопировать ссылку»: и файл,
			    и ссылка на него есть только у файла. Всё остальное — общее. */}
			<ContextMenu.Root
				open={menu !== null}
				anchor={menu?.anchor ?? null}
				onOpenChange={() => setMenu(null)}
				label={menuTarget?.name}
			>
				{menuTarget?.kind === "file" && (
					<>
						{/* Пункт показан у любого файла: заранее знать, окажется ли
						    содержимое текстом, нельзя — это решает сервер по самим
						    байтам. Двоичный файл окно объяснит и предложит закрыть,
						    как и превью. */}
						<ContextMenu.Item
							icon={EDIT_ICON}
							onSelect={() =>
								setEditTarget({
									id: menuTarget.id,
									token: menuTarget.token,
									name: menuTarget.name,
								})
							}
						>
							Редактировать
						</ContextMenu.Item>
						<ContextMenu.Item
							icon={DOWNLOAD_ICON}
							onSelect={() => {
								void downloadFileshareApi(menuTarget.token);
							}}
						>
							Скачать
						</ContextMenu.Item>
						<ContextMenu.Item
							icon={LINK_ICON}
							onSelect={() => {
								void copyFileshareLink(menuTarget.token);
							}}
						>
							Скопировать ссылку
						</ContextMenu.Item>
					</>
				)}

				{menuTarget && (
					<>
						<ContextMenu.Item
							icon={RENAME_ICON}
							onSelect={() => setRenameTarget(menuTarget)}
						>
							Переименовать
						</ContextMenu.Item>
						<ContextMenu.Item
							icon={MOVE_ICON}
							onSelect={() =>
								setMoveTarget({
									kind: menuTarget.kind,
									id: menuTarget.id,
									name: menuTarget.name,
									catalogId,
								})
							}
						>
							Переместить…
						</ContextMenu.Item>
						<ContextMenu.Item
							icon={TRASH_ICON}
							danger
							onSelect={() => setPendingDelete(menuTarget)}
						>
							Удалить
						</ContextMenu.Item>
					</>
				)}
			</ContextMenu.Root>

			{/* Создание по правому клику — десктопная замена кнопок на панели,
			    которые там скрыты (см. FilesharePage.module.css). */}
			<ContextMenu.Root
				open={createMenu !== null}
				anchor={createMenu}
				onOpenChange={() => setCreateMenu(null)}
				label="Создать"
			>
				<ContextMenu.Item
					icon={NEW_FILE_ICON}
					onSelect={() => setIsCreateFileOpen(true)}
				>
					Новый файл
				</ContextMenu.Item>
				<ContextMenu.Item
					icon={NEW_FOLDER_ICON}
					onSelect={() => setIsCreateOpen(true)}
				>
					Новый каталог
				</ContextMenu.Item>
			</ContextMenu.Root>

			<CreateCatalogModal
				open={isCreateOpen}
				isPending={isCreatingCatalog}
				onSubmit={submitCreateCatalog}
				onClose={() => setIsCreateOpen(false)}
			/>

			<CreateTextFileModal
				open={isCreateFileOpen}
				isPending={isUploading}
				onSubmit={submitCreateTextFile}
				onClose={() => setIsCreateFileOpen(false)}
			/>

			<EditContentModal
				target={editTarget}
				onClose={() => setEditTarget(null)}
			/>

			<RenameEntryModal
				target={renameTarget}
				isPending={isUpdating || isRenamingCatalog}
				onSubmit={submitRename}
				onClose={() => setRenameTarget(null)}
			/>

			<MoveEntryModal
				entry={moveTarget}
				isPending={isUpdating || isMovingCatalog}
				onSubmit={submitMove}
				onClose={() => setMoveTarget(null)}
			/>

			<ConfirmDialog
				open={pendingDelete !== null}
				title={
					pendingDelete?.kind === "folder"
						? "Удалить каталог?"
						: "Удалить файл?"
				}
				description={
					pendingDelete?.kind === "folder"
						? `Каталог «${pendingDelete.name}» будет удалён безвозвратно вместе со всем содержимым — вложенными каталогами и файлами.`
						: pendingDelete
							? `«${pendingDelete.name}» будет удалён безвозвратно.`
							: undefined
				}
				onConfirm={confirmDelete}
				onCancel={() => setPendingDelete(null)}
			/>

			<MarkdownPreviewModal file={preview} onClose={() => setPreview(null)} />

			<JsonPreviewModal
				file={jsonPreview}
				onClose={() => setJsonPreview(null)}
			/>

			<TextPreviewModal
				file={textPreview}
				onClose={() => setTextPreview(null)}
			/>

			<ImagePreviewModal
				file={imagePreview}
				onClose={() => setImagePreview(null)}
			/>

			<PdfPreviewModal file={pdfPreview} onClose={() => setPdfPreview(null)} />

			<MediaPreviewModal
				file={mediaPreview}
				onClose={() => setMediaPreview(null)}
			/>
		</FileDropZone>
	);
}
