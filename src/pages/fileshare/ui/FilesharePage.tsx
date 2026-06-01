import { useMemo, useState } from "react";
import {
	downloadFileshareApi,
	useFileshareStore,
} from "@/entities/fileshares/file";
import type { FileShareListItem } from "@/entities/fileshares/file";
import type { FileItem, FileType } from "../model/types";
import { FileCard } from "./FileCard";
import s from "./FileshareTestPage.module.css";
import ps from "./FilesharePage.module.css";

interface FolderItem {
	id: string;
	name: string;
	parentId: string | null;
	itemCount: number;
}

interface MockFileItem extends FileItem {
	folderId: string | null;
}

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

function contentTypeToFileType(contentType: string): FileType {
	if (contentType === "application/pdf") return "pdf";
	if (contentType.startsWith("image/")) return "img";
	if (contentType.startsWith("video/")) return "vid";
	if (contentType.includes("zip") || contentType.includes("archive"))
		return "zip";
	return "doc";
}

function toMockFileItem(f: FileShareListItem): MockFileItem {
	return {
		id: f.id,
		token: f.token,
		name: f.fileName,
		size: formatBytes(f.size),
		date: formatDate(f.createdAt),
		downloads: f.downloads,
		type: contentTypeToFileType(f.contentType),
		access: "public",
		folderId: null,
	};
}

const MOCK_FOLDERS: FolderItem[] = [
	{ id: "f1", name: "Документы", parentId: null, itemCount: 5 },
	{ id: "f2", name: "Фотографии", parentId: null, itemCount: 12 },
	{ id: "f3", name: "Видео", parentId: null, itemCount: 3 },
	{ id: "f4", name: "Отчёты 2024", parentId: "f1", itemCount: 8 },
	{ id: "f5", name: "Контракты", parentId: "f1", itemCount: 4 },
	{ id: "f6", name: "Личные фото", parentId: "f2", itemCount: 7 },
];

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
	const [folders, setFolders] = useState<FolderItem[]>(MOCK_FOLDERS);
	const { files: rawFiles } = useFileshareStore();
	const files = useMemo<MockFileItem[]>(
		() => rawFiles.map(toMockFileItem),
		[rawFiles],
	);
	const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
	const [breadcrumb, setBreadcrumb] = useState<BreadcrumbEntry[]>([
		{ id: null, name: "Главная" },
	]);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [showInput, setShowInput] = useState(false);
	const [newName, setNewName] = useState("");

	const currentFolders = folders.filter((f) => f.parentId === currentFolderId);
	const currentFiles = files.filter((f) => f.folderId === currentFolderId);

	function navigateInto(folder: FolderItem) {
		setCurrentFolderId(folder.id);
		setBreadcrumb((prev) => [...prev, { id: folder.id, name: folder.name }]);
		setSelectedId(null);
	}

	function navigateToCrumb(index: number) {
		const crumb = breadcrumb[index];
		setCurrentFolderId(crumb.id);
		setBreadcrumb((prev) => prev.slice(0, index + 1));
		setSelectedId(null);
	}

	function createFolder() {
		const name = newName.trim();
		if (!name) return;
		const folder: FolderItem = {
			id: `f${Date.now()}`,
			name,
			parentId: currentFolderId,
			itemCount: 0,
		};
		setFolders((prev) => [...prev, folder]);
		setNewName("");
		setShowInput(false);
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
		<>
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
						className={ps.textInput}
						placeholder="Название каталога"
						value={newName}
						autoFocus
						onChange={(e) => setNewName(e.target.value)}
						onKeyDown={handleKeyDown}
					/>
					<button
						type="button"
						className={ps.sendBtn}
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
					<div className={ps.sectionLabel}>Каталоги</div>
					<div className={`${ps.filesGrid} ${s.folderGrid}`}>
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
								<div className={s.folderCount}>{folder.itemCount} эл.</div>
							</div>
						))}
					</div>
				</>
			)}

			{currentFiles.length > 0 && (
				<>
					<div className={ps.sectionLabel}>Файлы</div>
					<div className={ps.filesGrid}>
						{currentFiles.map((file) => (
							<FileCard
								key={file.id}
								file={file}
								selected={selectedId === file.id}
								onSelect={() => {
									setSelectedId(file.id);
									downloadFileshareApi(file.token);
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
				</div>
			)}
		</>
	);
}
