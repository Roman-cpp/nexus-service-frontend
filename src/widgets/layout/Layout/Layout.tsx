import { useRef, useState } from "react";
import { Outlet } from "react-router";
import { UploadFileTrigger, UploadFolderTrigger } from "@/features/fileshare";
import { BottomBar } from "../BottomBar";
import { SidebarContent } from "../Sidebar";
import { Topbar } from "../Topbar";
import s from "./Layout.module.css";

export function Layout() {
	const [drawerOpen, setDrawerOpen] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const folderInputRef = useRef<HTMLInputElement>(null);

	const triggerUploadFile = () => fileInputRef.current?.click();
	const triggerUploadFolder = () => folderInputRef.current?.click();

	return (
		<div className={s.page}>
			<div
				className={`${s.overlay} ${drawerOpen ? s.overlayVisible : ""}`}
				onClick={() => setDrawerOpen(false)}
			/>
			<div className={`${s.drawer} ${drawerOpen ? s.drawerOpen : ""}`}>
				<SidebarContent onNavigate={() => setDrawerOpen(false)} />
			</div>
			<aside className={s.sidebar}>
				<SidebarContent />
			</aside>
			<div className={s.main}>
				<Topbar
					onMenuClick={() => setDrawerOpen(true)}
					onUploadFile={triggerUploadFile}
					onUploadFolder={triggerUploadFolder}
				/>
				<div className={s.content}>
					<Outlet />
				</div>
				<BottomBar />
			</div>
			<UploadFileTrigger ref={fileInputRef} />
			<UploadFolderTrigger ref={folderInputRef} />
		</div>
	);
}
