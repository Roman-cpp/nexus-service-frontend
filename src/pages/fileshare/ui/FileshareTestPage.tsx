import { useState } from "react";
import type { FileItem, FileType, AccessType } from "../model/types";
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

const MOCK_FOLDERS: FolderItem[] = [
	{ id: "f1", name: "Документы", parentId: null, itemCount: 5 },
	{ id: "f2", name: "Фотографии", parentId: null, itemCount: 12 },
	{ id: "f3", name: "Видео", parentId: null, itemCount: 3 },
	{ id: "f4", name: "Отчёты 2024", parentId: "f1", itemCount: 8 },
	{ id: "f5", name: "Контракты", parentId: "f1", itemCount: 4 },
	{ id: "f6", name: "Личные фото", parentId: "f2", itemCount: 7 },
];

const MOCK_FILES: MockFileItem[] = [
	{
		id: "1",
		token: "tok1",
		name: "README.pdf",
		size: "1.2 МБ",
		date: "Сегодня",
		downloads: 5,
		type: "pdf",
		access: "public",
		folderId: null,
	},
	{
		id: "2",
		token: "tok2",
		name: "avatar.png",
		size: "340 КБ",
		date: "Вчера",
		downloads: 2,
		type: "img",
		access: "private",
		folderId: null,
	},
	{
		id: "3",
		token: "tok3",
		name: "archive.zip",
		size: "18.4 МБ",
		date: "3 дн. назад",
		downloads: 11,
		type: "zip",
		access: "public",
		folderId: null,
	},
	{
		id: "4",
		token: "tok4",
		name: "presentation.pdf",
		size: "4.7 МБ",
		date: "Сегодня",
		downloads: 0,
		type: "pdf",
		access: "private",
		folderId: "f1",
	},
	{
		id: "5",
		token: "tok5",
		name: "notes.doc",
		size: "88 КБ",
		date: "Вчера",
		downloads: 3,
		type: "doc",
		access: "public",
		folderId: "f1",
	},
	{
		id: "6",
		token: "tok6",
		name: "photo_vacation.jpg",
		size: "5.1 МБ",
		date: "5 дн. назад",
		downloads: 8,
		type: "img",
		access: "public",
		folderId: "f2",
	},
	{
		id: "7",
		token: "tok7",
		name: "tutorial.mp4",
		size: "220 МБ",
		date: "2 дн. назад",
		downloads: 14,
		type: "vid",
		access: "public",
		folderId: "f3",
	},
	{
		id: "8",
		token: "tok8",
		name: "Q1_report.pdf",
		size: "2.3 МБ",
		date: "Сегодня",
		downloads: 1,
		type: "pdf",
		access: "private",
		folderId: "f4",
	},
	{
		id: "9",
		token: "tok9",
		name: "contract_2024.doc",
		size: "130 КБ",
		date: "7 дн. назад",
		downloads: 6,
		type: "doc",
		access: "private",
		folderId: "f5",
	},
];

const FOLDER_ICON = (
	<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
		<path d="M2 4.5A1.5 1.5 0 013.5 3h2.586a1 1 0 01.707.293L8.5 5H12.5A1.5 1.5 0 0114 6.5v5A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5v-7z" />
	</svg>
);

interface BreadcrumbEntry {
	id: string | null;
	name: string;
}

export function FileshareTestPage() {
	const [folders, setFolders] = useState<FolderItem[]>(MOCK_FOLDERS);
	const [files] = useState<MockFileItem[]>(MOCK_FILES);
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
				>
					<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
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
					<button className={ps.sendBtn} onClick={createFolder} disabled={!newName.trim()}>
						Создать
					</button>
					<button
						className={s.cancelBtn}
						onClick={() => { setShowInput(false); setNewName(""); }}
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
								onSelect={() => setSelectedId(file.id)}
							/>
						))}
					</div>
				</>
			)}

			{isEmpty && (
				<div className={s.empty}>
					<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
						<path d="M6 14a4 4 0 014-4h7.757a2 2 0 011.414.586L22 14H38a4 4 0 014 4v18a4 4 0 01-4 4H10a4 4 0 01-4-4V14z" />
					</svg>
					<span>Каталог пуст</span>
				</div>
			)}
		</>
	);
}
