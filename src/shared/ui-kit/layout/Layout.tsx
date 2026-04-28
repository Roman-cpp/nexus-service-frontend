import { useState, useRef, useCallback } from "react";
import { Outlet, useOutletContext } from "react-router";
import { SidebarContent } from "./Sidebar";
import { Topbar } from "../../../pages/fileshare/ui/Topbar";
import { Toast } from "../../../pages/fileshare/ui/Toast";
import s from "./../../../pages/fileshare/ui/FilesharePage.module.css";

export function Layout() {
	const [drawerOpen, setDrawerOpen] = useState(false);
	// const [selectedFile] = useState<FileItem>(FILES[0]);
	const [toast, setToast] = useState("");
	const [toastVisible, setToastVisible] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);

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
					<Topbar
						onMenuClick={() => setDrawerOpen(true)}
						onUpload={triggerUpload}
					/>
					<div className={s.content}>
						<Outlet />
					</div>
				</div>
			</div>
			<Toast message={toast} visible={toastVisible} />
		</>
	);
}
