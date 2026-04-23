import { useState, useRef, useCallback, type ReactNode } from "react";
import type { FileItem } from "../model/types";
import { SidebarContent } from "./Sidebar";
import { Topbar } from "./Topbar";
import { PreviewPanel } from "./PreviewPanel";
import { Toast } from "./Toast";
import s from "./FilesharePage.module.css";

const FILES: FileItem[] = [
	{
		id: "1",
		name: "Отчёт Q2.pdf",
		size: "2.3 МБ",
		date: "Сегодня",
		downloads: 12,
		type: "pdf",
		access: "public",
	},
	{
		id: "2",
		name: "banner-new.png",
		size: "840 КБ",
		date: "Вчера",
		downloads: 3,
		type: "img",
		access: "private",
	},
	{
		id: "3",
		name: "договор.docx",
		size: "128 КБ",
		date: "2 дня назад",
		downloads: 7,
		type: "doc",
		access: "public",
	},
	{
		id: "4",
		name: "archive.zip",
		size: "15.7 МБ",
		date: "Вчера",
		downloads: 1,
		type: "zip",
		access: "private",
	},
	{
		id: "5",
		name: "demo-video.mp4",
		size: "78 МБ",
		date: "Сегодня",
		downloads: 5,
		type: "vid",
		access: "public",
	},
	{
		id: "6",
		name: "data-2024.csv",
		size: "1.2 МБ",
		date: "3 дня назад",
		downloads: 9,
		type: "doc",
		access: "public",
	},
];

interface LayoutProps {
	children: ReactNode;
	activeNav: string;
	onNavChange: (id: string) => void;
}

export function Layout({ children, activeNav, onNavChange }: LayoutProps) {
	const [drawerOpen, setDrawerOpen] = useState(false);
	const [selectedFile, setSelectedFile] = useState<FileItem>(FILES[0]);
	const [toast, setToast] = useState("");
	const [toastVisible, setToastVisible] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const toastTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

	const showToast = useCallback((msg: string) => {
		setToast(msg);
		setToastVisible(true);
		clearTimeout(toastTimerRef.current);
		toastTimerRef.current = setTimeout(() => setToastVisible(false), 2200);
	}, []);

	const triggerUpload = () => fileInputRef.current?.click();

	return (
		<div className={s.page}>
			<div
				className={`${s.overlay} ${drawerOpen ? s.overlayVisible : ""}`}
				onClick={() => setDrawerOpen(false)}
			/>
			<div className={`${s.drawer} ${drawerOpen ? s.drawerOpen : ""}`}>
				<SidebarContent
					activeNav={activeNav}
					onNavChange={(id) => {
						onNavChange(id);
						setDrawerOpen(false);
					}}
				/>
			</div>
			<aside className={s.sidebar}>
				<SidebarContent activeNav={activeNav} onNavChange={onNavChange} />
			</aside>
			<div className={s.main}>
				<Topbar
					onMenuClick={() => setDrawerOpen(true)}
					onUpload={triggerUpload}
				/>

				<div className={s.content}>{children}</div>

				<PreviewPanel
					file={selectedFile}
					onDownload={() => showToast("Скачивание начато")}
					onCopyLink={() => showToast("Ссылка скопирована")}
				/>

				<Toast message={toast} visible={toastVisible} />
			</div>{" "}
		</div>
	);
}
