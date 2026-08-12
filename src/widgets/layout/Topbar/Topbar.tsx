import { NavLink } from "react-router";
import { useSessionStore } from "@/core/auth/store/useSessionStore";
import { selectUser } from "@/core/auth/store/useSessionStore.selectors";
import s from "./Topbar.module.css";

interface Props {
	onMenuClick: () => void;
	onUpload: () => void;
}

export function Topbar({ onMenuClick, onUpload }: Props) {
	const user = useSessionStore(selectUser);

	return (
		<header className={s.topbar}>
			<button className={s.hamburger} onClick={onMenuClick} aria-label="Меню">
				<svg viewBox="0 0 16 16">
					<path d="M2 4h12M2 8h12M2 12h12" />
				</svg>
			</button>

			{/* Только на телефоне: там гамбургера нет — навигация уехала в нижнюю
			    панель, — и левый край шапки иначе пустует. */}
			<span className={s.title}>Fileshare</span>

			<div className={s.topbarRight}>
				<button className={`${s.btn} ${s.btnAccent}`} onClick={onUpload}>
					<svg viewBox="0 0 16 16">
						<path d="M8 11V4M4 7l4 4 4-4M3 13h10" />
					</svg>
					<span className={s.btnLabel}>Загрузить</span>
				</button>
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
