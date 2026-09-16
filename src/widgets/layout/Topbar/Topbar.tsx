import { useRef, useState } from "react";
import { NavLink } from "react-router";
import { useSessionStore } from "@/core/auth/store/useSessionStore";
import { selectUser } from "@/core/auth/store/useSessionStore.selectors";
import {
	anchorFromElement,
	ContextMenu,
	type ContextMenuAnchor,
} from "@/shared/ui-kit/overlays";
import s from "./Topbar.module.css";

const FILE_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M9 1.5H4.5A1.5 1.5 0 003 3v10a1.5 1.5 0 001.5 1.5h7A1.5 1.5 0 0013 13V5.5L9 1.5z" />
		<path d="M9 1.5V5.5H13" />
	</svg>
);

const FOLDER_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M2 4.5A1.5 1.5 0 013.5 3h2.586a1 1 0 01.707.293L8.5 5H12.5A1.5 1.5 0 0114 6.5v5A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5v-7z" />
	</svg>
);

interface Props {
	onMenuClick: () => void;
	onUploadFile: () => void;
	onUploadFolder: () => void;
}

export function Topbar({ onMenuClick, onUploadFile, onUploadFolder }: Props) {
	const user = useSessionStore(selectUser);
	const uploadBtnRef = useRef<HTMLButtonElement>(null);
	const [uploadMenuAnchor, setUploadMenuAnchor] =
		useState<ContextMenuAnchor | null>(null);

	return (
		<header className={s.topbar}>
			<button
				type="button"
				className={s.hamburger}
				onClick={onMenuClick}
				aria-label="Меню"
			>
				<svg viewBox="0 0 16 16">
					<path d="M2 4h12M2 8h12M2 12h12" />
				</svg>
			</button>

			{/* Только на телефоне: там гамбургера нет — навигация уехала в нижнюю
			    панель, — и левый край шапки иначе пустует. */}
			<span className={s.title}>Nexus</span>

			<div className={s.topbarRight}>
				<button
					type="button"
					ref={uploadBtnRef}
					className={`${s.btn} ${s.btnAccent}`}
					onClick={() =>
						setUploadMenuAnchor(
							anchorFromElement(uploadBtnRef.current as HTMLElement),
						)
					}
				>
					<svg viewBox="0 0 16 16">
						<path d="M8 11V4M4 7l4 4 4-4M3 13h10" />
					</svg>
					<span className={s.btnLabel}>Загрузить</span>
				</button>
				<ContextMenu.Root
					open={uploadMenuAnchor !== null}
					anchor={uploadMenuAnchor}
					onOpenChange={() => setUploadMenuAnchor(null)}
					label="Загрузить"
				>
					<ContextMenu.Item icon={FILE_ICON} onSelect={onUploadFile}>
						Файл…
					</ContextMenu.Item>
					<ContextMenu.Item icon={FOLDER_ICON} onSelect={onUploadFolder}>
						Папку…
					</ContextMenu.Item>
				</ContextMenu.Root>
				{user && (
					<NavLink
						to="/profile"
						className={({ isActive }) =>
							`${s.avatarBtn} ${isActive ? s.avatarBtnActive : ""}`
						}
						aria-label="Профиль"
					>
						{user.firstName}
					</NavLink>
				)}
			</div>
		</header>
	);
}
