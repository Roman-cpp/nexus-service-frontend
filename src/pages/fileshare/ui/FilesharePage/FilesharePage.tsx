import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { Catalog } from "@/entities/fileshares/catalog";
import { useCatalogStore } from "@/entities/fileshares/catalog";
import type { FileShareListItem } from "@/entities/fileshares/file";
import {
	downloadFileshareApi,
	isImageFile,
	isMarkdownFile,
	isPdfFile,
	isTextFile,
	useFileshareStore,
} from "@/entities/fileshares/file";
import type {
	ImagePreviewTarget,
	MarkdownPreviewTarget,
	MediaPreviewTarget,
	PdfPreviewTarget,
	TextPreviewTarget,
} from "@/features/fileshare";
import {
	FileDropZone,
	ImagePreviewModal,
	MarkdownPreviewModal,
	MediaPreviewModal,
	PdfPreviewModal,
	TextPreviewModal,
} from "@/features/fileshare";
import { ConfirmDialog } from "@/shared/ui-kit/overlays";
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
	if (isPdfFile(fileName, contentType)) return "pdf";
	if (isImageFile(fileName, contentType)) return "img";
	if (isTextFile(fileName, contentType)) return "txt";
	if (contentType.startsWith("video/")) return "vid";
	if (contentType.startsWith("audio/")) return "aud";
	if (contentType.includes("zip") || contentType.includes("archive"))
		return "zip";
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

interface BreadcrumbEntry {
	id: string | null;
	name: string;
}

export function FilesharePage() {
	const [searchParams, setSearchParams] = useSearchParams();
	const catalogId = searchParams.get("catalogId");

	const {
		catalogs: currentFolders,
		createCatalog,
		deleteCatalog,
	} = useCatalogStore({ parentId: catalogId });
	const { files: rawFiles, deleteFileshare } = useFileshareStore({
		filters: { catalogId },
	});
	const currentFiles = useMemo<FileItem[]>(
		() => rawFiles.map(toFileItem),
		[rawFiles],
	);

	const [breadcrumb, setBreadcrumb] = useState<BreadcrumbEntry[]>([
		{ id: null, name: "Главная" },
	]);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [showInput, setShowInput] = useState(false);
	const [newName, setNewName] = useState("");
	const [pendingDelete, setPendingDelete] = useState<
		| { kind: "file"; id: string; name: string }
		| { kind: "folder"; id: string; name: string }
		| null
	>(null);
	const [preview, setPreview] = useState<MarkdownPreviewTarget | null>(null);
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

	/**
	 * Markdown, текст, картинки, PDF, видео и аудио открываем в модалке,
	 * остальное сразу скачиваем.
	 */
	function openFile(file: FileItem) {
		setSelectedId(file.id);
		if (file.type === "md") {
			setPreview({ token: file.token, name: file.name });
		} else if (file.type === "txt") {
			setTextPreview({ token: file.token, name: file.name });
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
		} else {
			downloadFileshareApi(file.token);
		}
	}

	function confirmDelete() {
		if (!pendingDelete) return;
		if (pendingDelete.kind === "file") {
			deleteFileshare(pendingDelete.id);
		} else {
			deleteCatalog(pendingDelete.id);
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

	function createFolder() {
		const name = newName.trim();
		if (!name) return;
		createCatalog(
			{ name, parentId: catalogId },
			{
				onSuccess: () => {
					setNewName("");
					setShowInput(false);
				},
			},
		);
	}

	function handleKeyDown(e: React.KeyboardEvent) {
		if (e.key === "Enter") createFolder();
		if (e.key === "Escape") {
			setShowInput(false);
			setNewName("");
		}
	}

	const isEmpty = currentFolders.length === 0 && currentFiles.length === 0;

	return (
		<FileDropZone catalogId={catalogId}>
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
					onClick={() => setShowInput(true)}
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
			</div>

			{showInput && (
				<div className={s.createRow}>
					<input
						className={s.textInput}
						placeholder="Название каталога"
						value={newName}
						autoFocus
						onChange={(e) => setNewName(e.target.value)}
						onKeyDown={handleKeyDown}
					/>
					<button
						type="button"
						className={s.sendBtn}
						onClick={createFolder}
						disabled={!newName.trim()}
					>
						Создать
					</button>
					<button
						type="button"
						className={s.cancelBtn}
						onClick={() => {
							setShowInput(false);
							setNewName("");
						}}
					>
						Отмена
					</button>
				</div>
			)}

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
								data-selected={selectedId === folder.id}
								title="Дважды нажмите для открытия"
							>
								<div className={s.folderThumb}>{FOLDER_ICON}</div>
								<div className={s.folderName}>{folder.name}</div>
								{selectedId === folder.id && (
									<button
										type="button"
										className={s.cancelBtn}
										onClick={(e) => {
											e.stopPropagation();
											setPendingDelete({
												kind: "folder",
												id: folder.id,
												name: folder.name,
											});
										}}
									>
										Удалить
									</button>
								)}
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
								onDelete={() => {
									setPendingDelete({
										kind: "file",
										id: file.id,
										name: file.name,
									});
								}}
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

			<ConfirmDialog
				open={pendingDelete !== null}
				title={
					pendingDelete?.kind === "folder"
						? "Удалить каталог?"
						: "Удалить файл?"
				}
				description={
					pendingDelete
						? `«${pendingDelete.name}» будет удалён безвозвратно.`
						: undefined
				}
				onConfirm={confirmDelete}
				onCancel={() => setPendingDelete(null)}
			/>

			<MarkdownPreviewModal file={preview} onClose={() => setPreview(null)} />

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
