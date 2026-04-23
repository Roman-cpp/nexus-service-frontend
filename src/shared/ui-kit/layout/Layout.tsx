import { useState, useRef, useCallback } from "react";
import { Outlet, useOutletContext } from "react-router";
import type { FileItem } from "../../../pages/fileshare/model/types";
import { SidebarContent } from "../../../pages/fileshare/ui/Sidebar";
import { Topbar } from "../../../pages/fileshare/ui/Topbar";
import { PreviewPanel } from "../../../pages/fileshare/ui/PreviewPanel";
import { BottomNav } from "../../../pages/fileshare/ui/BottomNav";
import { Toast } from "../../../pages/fileshare/ui/Toast";
import s from "./../../../pages/fileshare/ui/FilesharePage.module.css";

const FILES: FileItem[] = [
	{ id: "1", name: "Отчёт Q2.pdf", size: "2.3 МБ", date: "Сегодня", downloads: 12, type: "pdf", access: "public" },
	{ id: "2", name: "banner-new.png", size: "840 КБ", date: "Вчера", downloads: 3, type: "img", access: "private" },
	{ id: "3", name: "договор.docx", size: "128 КБ", date: "2 дня назад", downloads: 7, type: "doc", access: "public" },
];

type LayoutContext = {
	showToast: (msg: string) => void;
	triggerUpload: () => void;
};

export function useLayoutContext() {
	return useOutletContext<LayoutContext>();
}

export function Layout() {
	const [drawerOpen, setDrawerOpen] = useState(false);
	const [selectedFile] = useState<FileItem>(FILES[0]);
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
		<>
			<div className={s.page}>
				<div
					className={`${s.overlay} ${drawerOpen ? s.overlayVisible : ""}`}
					onClick={() => setDrawerOpen(false)}
				/>
				<div className={`${s.drawer} ${drawerOpen ? s.drawerOpen : ""}`}>
					<SidebarContent />
				</div>
				<aside className={s.sidebar}>
					<SidebarContent />
				</aside>
				<div className={s.main}>
					<Topbar onMenuClick={() => setDrawerOpen(true)} onUpload={triggerUpload} />
					<div className={s.content}>
						<Outlet context={{ showToast, triggerUpload } satisfies LayoutContext} />
						<BottomNav onUpload={triggerUpload} />
					</div>
					<PreviewPanel
						file={selectedFile}
						onDownload={() => showToast("Скачивание начато")}
						onCopyLink={() => showToast("Ссылка скопирована")}
					/>
				</div>
			</div>
			<input
				ref={fileInputRef}
				type="file"
				multiple
				style={{ display: "none" }}
				onChange={() => showToast("Файлы добавлены")}
			/>
			<Toast message={toast} visible={toastVisible} />
		</>
	);
}
