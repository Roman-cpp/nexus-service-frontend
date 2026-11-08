import { useRef, useState } from "react";
import { Outlet } from "react-router";
import { UploadFileTrigger, UploadFolderTrigger } from "@/features/fileshare";
import { BottomBar } from "../BottomBar";
import { readSidebarCollapsed, writeSidebarCollapsed } from "../lib/sidebar";
import { SidebarContent, SidebarToggle } from "../Sidebar";
import { Topbar } from "../Topbar";
import s from "./Layout.module.css";

export function Layout() {
	const [drawerOpen, setDrawerOpen] = useState(false);
	// только у широкой панели: в выезжающей на узком экране место есть всегда
	const [collapsed, setCollapsed] = useState(readSidebarCollapsed);

	const toggleSidebar = () => {
		setCollapsed((prev) => {
			writeSidebarCollapsed(!prev);
			return !prev;
		});
	};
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
			<aside
				className={`${s.sidebar} ${collapsed ? s.sidebarCollapsed : ""}`}
				aria-label="Разделы"
			>
				<SidebarContent collapsed={collapsed} />
				<SidebarToggle collapsed={collapsed} onToggle={toggleSidebar} />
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
